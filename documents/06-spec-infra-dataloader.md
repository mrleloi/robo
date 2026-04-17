# Repository Spec: ms-robo-dataloader & Shared Infrastructure

---

## Part A: ms-robo-dataloader (Placeholder)

> **Status**: ⚠️ **Empty/placeholder repository** — no active code

### Current State
The repository contains only:
```
ms-robo-dataloader/
├── .git/
├── .gitignore
└── README.md
```

### Intended Purpose
Based on naming and the broader architecture, this repository is intended to be a **data loading/ETL service** — likely for:
- Batch data imports from external sources
- SUS8 Redshift data synchronization (currently handled inline by ms-robo-admin)
- Scheduled data pipeline jobs
- Data transformation and validation

> [!NOTE]
> Currently, user data sync (SUS8 Redshift) is handled within `ms-robo-admin` via the `user-sync` domain context. A future evolution may extract this into `ms-robo-dataloader` as a dedicated microservice.

---

## Part B: Shared Infrastructure

### 1. Docker Compose (`infra/docker-compose.infra.yaml`)

> [!WARNING]
> The infra file in the `infra/` directory is currently empty (0 bytes). The actual docker-compose file may be located elsewhere or managed separately. The handover documentation describes this infrastructure:

| Service | Image | Port Mapping | Purpose |
|---|---|---|---|
| **PostgreSQL** | `postgres:17.5-alpine` | 5433:5432 | Shared DB for both backends |
| **SonarQube** | `sonarqube:lts-community` | 9100:9000 | Code quality analysis |
| **Keycloak** | `quay.io/keycloak/keycloak:26.2` | 8080:8080 | SSO identity provider |

**Network**: `robo-network` (bridge)

### PostgreSQL Details
| Property | Value |
|---|---|
| Database | `uob_portal` |
| User | `postgres` |
| Password | `postgres` |
| Also initializes | `keycloak` database via `infra/postgres/init-keycloak-db.sh` |
| Data persistence | `./data/postgres/` |

### Keycloak Configuration
| Setting | Value |
|---|---|
| Admin user | `admin` / `admin` |
| Realm | `uobkh` (auto-imported from `infra/keycloak/realm-uobkh.json`) |
| Access token lifetime | 300s (5 minutes) |
| SSO session idle | 1800s (30 minutes) |
| SSO session max | 36000s (10 hours) |
| Default scopes | profile, email, roles, web-origins, acr |

### Keycloak Clients

| Client ID | Type | Service | Redirect URIs |
|---|---|---|---|
| `robo` | Confidential | ms-robo-web backend | N/A (service-to-service) |
| `robo-admin` | Confidential (service account) | ms-robo-admin backend | N/A |
| `robo-frontend` / `robo-web-public` | Public | mfe-robo-web browser SSO | `http://localhost:*` |

### Keycloak Test Users

| Username | Password | Role |
|---|---|---|
| `admin` | `Admin@123` | System Administrator |
| `testuser` | `User@123` | Client/User |
| `trader` | `Trader@123` | Trading Representative |
| `backoffice` | `BackOffice@123` | Back Office / Portfolio Manager |
| `staff` | `Staff@123` | Staff |

---

### 2. Data Directories

```
data/
├── postgres/          # PostgreSQL data volumes
├── redis/             # Redis persistence (RDB + AOF)
├── minio/             # MinIO S3-compatible storage
│   └── uob-attachments/  # User attachment bucket
└── sonarqube/         # SonarQube data, logs, extensions
```

---

### 3. Deployment Infrastructure

All 4 active projects have deployment manifests in `deployment/`:

```
deployment/
├── base.yaml          # Base configuration template
├── uat.yaml           # UAT environment overrides
└── prod.yaml          # Production environment overrides
```

#### Container Images

**Backends** (ms-robo-admin, ms-robo-web):
| Property | Value |
|---|---|
| Base image | Red Hat UBI8 Node.js 22 |
| Package manager | Bun (explicitly installed) |
| User | 1001 (non-root, OpenShift-compliant) |
| Build | Multi-stage with frozen lockfile |

**Frontends** (mfe-robo-admin, mfe-robo-web):
| Property | Value |
|---|---|
| Base image | Red Hat UBI8 Nginx 1.24 |
| Serving | Nginx with SPA routing (`try_files $uri $uri/ /index.html`) |
| Port | 8080 |
| Caching | Static assets 1 year, HTML never cached |

#### Kubernetes Settings
| Setting | Value |
|---|---|
| Replicas | 1 |
| Strategy | RollingUpdate |
| Istio service mesh | Enabled |
| Node selector | `workload: compute` |
| Pod anti-affinity | Prefer different zones |

#### Environments

| Environment | Namespace | Domain |
|---|---|---|
| UAT | `uobrobo-uat` | `aws001nonprod.uobkayhian.com` |
| Production | `uobrobo-prod` | `aws001.uobkayhian.com` |

**Image registry**: OpenShift internal
```
image-registry.openshift-image-registry.svc:5000/uobrobo-{env}/{service}:{version}
```

#### Istio Configuration
Each service has:
- **VirtualService** — HTTP routing rules
- **Gateway** — Ingress gateway configuration
- Domain-based routing per environment

#### Environment Configuration
- **Backend**: `.env` files embedded in Kubernetes ConfigMaps
- **Frontend**: Environment variables baked at build time via `VITE_` prefix

---

### 4. Startup & Shutdown Scripts

```bash
# Start all services
./start-all.sh                 # Start everything
./start-all.sh --backend-only  # Infrastructure + backends only
./start-all.sh --frontend-only # Frontends only (no infra)
./start-all.sh --no-infra      # All apps, skip Docker

# Stop all services
./stop-all.sh                  # Stop apps only (keep Docker)
./stop-all.sh --infra          # Also stop Docker infrastructure
./stop-all.sh --infra-only     # Stop Docker only
```

**Startup sequence**:
1. Docker infrastructure (`docker compose -f docker-compose.infra.yaml up -d`)
2. Wait for PostgreSQL health check
3. Wait for Redis health check
4. Install dependencies if `node_modules` missing
5. Start 4 services in parallel with colored log output

---

### 5. E2E Testing

| Property | Value |
|---|---|
| Framework | Playwright (workspace-level) |
| Config | `playwright.config.ts` |
| Timeout | 60 seconds per test |
| Retries | 0 |

#### Test Suites

| Suite | File | Base URL | Purpose |
|---|---|---|---|
| `rbac-admin-api` | `rbac-admin-api.spec.ts` | http://localhost:3002 | Admin API RBAC permission matrix |
| `rbac-web-api` | `rbac-web-api.spec.ts` | http://localhost:3001 | Client API RBAC verification |
| `clients-api` | `clients-api.spec.ts` | http://localhost:3002 | Client endpoint validation |

#### RBAC Test Matrix
`rbac-admin-api.spec.ts` (935 lines) tests:
- **5 roles**: client, tr, pm, staff, admin
- **17 endpoint groups**: user role assignment, portfolio operations, questionnaires, risk profiling, withdraw requests, model portfolios, funding requests, TR endpoints, instrument & order management

---

### 6. Quality & DevOps

| Tool | Purpose |
|---|---|
| **SonarQube** | Code quality analysis (port 9100) |
| **ESLint** | Linting (flat config) |
| **Prettier** | Code formatting |
| **Husky** | Git hooks |
| **Commitlint** | Conventional commit enforcement |
| **Changesets** | Version management |
| **Knip** | Dead code detection |

#### Code Style Rules
| Rule | Value |
|---|---|
| Quotes | Single quotes |
| Trailing commas | Always |
| File naming | kebab-case (`user-sync.service.ts`) |
| Class naming | PascalCase with suffix (`LoginCommand`, `UserRepositoryAdapter`) |
| Unused vars | Prefix with `_` |

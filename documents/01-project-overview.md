# UOB Robo Advisory Platform — Master Project Specification

> **Platform**: UTRADE Robo — UOB Kay Hian (Cambodia)
> **Version**: 1.0 | **Date**: 2026-03-27
> **Source**: Handover PDF (28 pages) + Functional Specification DOCX

---

## 1. Executive Summary

The **UTRADE Robo Advisor** is a wealth management platform built for **UOB Kay Hian (Cambodia)**. It enables:
- **Clients** → receive automated portfolio recommendations based on risk profiles, execute trades, manage funding/withdrawal requests, monitor portfolio performance
- **Admins / Trading Representatives (TRs)** → manage client accounts, approve requests, oversee portfolio operations through a dedicated admin interface

### Business Capabilities

| Capability | Description |
|---|---|
| **Risk Profiling** | Questionnaire-based risk assessment with score-to-profile mapping |
| **Portfolio Management** | Automated portfolio allocation based on model templates and risk levels |
| **Trading** | Order execution via FNZ/Tapico integration with multi-currency support |
| **Request Workflows** | Funding deposits, withdrawals, and portfolio strategy changes with approval flows |
| **User Sync** | Automated user synchronization from SUS8 Redshift datalake |
| **SSO Authentication** | Keycloak OIDC integration with PKCE for secure single sign-on |
| **RBAC** | Role-based access control with permission scoping (global > company > branch > own) |
| **Reporting** | Holdings tracking, valuation snapshots, and export capabilities |

---

## 2. System Architecture

### 2.1 High-Level Architecture

```
                    ┌─────────────────────────────────────────────────┐
                    │                   Clients                       │
                    └───────────┬─────────────────┬───────────────────┘
                                │                 │
                    ┌───────────▼──────┐ ┌────────▼──────────┐
                    │  mfe-robo-admin  │ │   mfe-robo-web    │
                    │  (Admin UI)      │ │   (Client UI)     │
                    │  Port 5173       │ │   Port 5174       │
                    │  React 19 + Vite │ │   React 19 + Vite │
                    └───────────┬──────┘ └────────┬──────────┘
                                │                 │
                    ┌───────────▼──────┐ ┌────────▼──────────┐
                    │  ms-robo-admin   │ │   ms-robo-web     │
                    │  (Admin API)     │ │   (Client API)    │
                    │  Port 3002       │ │   Port 3001       │
                    │  NestJS + CQRS   │ │   NestJS + CQRS   │
                    └──┬────┬────┬─────┘ └──┬────┬────┬──────┘
                       │    │    │           │    │    │
              ┌────────▼┐ ┌─▼──┐ ┌──────────▼┐ ┌▼────▼────────┐
              │PostgreSQL│ │Redis│ │ Keycloak  │ │ FNZ/Tapico   │
              │Port 5433 │ │6379 │ │ Port 8080 │ │ Trading API  │
              └──────────┘ └────┘ └───────────┘ └──────────────┘
                                        │
                              ┌─────────▼─────────┐
                              │  SUS8 Redshift     │
                              │  (User Datalake)   │
                              └────────────────────┘
```

### 2.2 Repository Overview (5 Repos)

| # | Repository | Type | Version | Port | Role |
|---|---|---|---|---|---|
| 1 | `ms-robo-admin` | NestJS Backend | 1.10.0 | 3002 | Admin API, **Schema Owner** |
| 2 | `ms-robo-web` | NestJS Backend | 1.10.1 | 3001 | Client API, Schema Consumer |
| 3 | `mfe-robo-admin` | React Frontend | 1.4.1 | 5173 | Admin Dashboard UI |
| 4 | `mfe-robo-web` | React Frontend | 1.5.2 | 5174 | Client Web Portal |
| 5 | `ms-robo-dataloader` | Service | — | — | Data loading (currently empty/placeholder) |

> [!IMPORTANT]
> `ms-robo-dataloader` is currently a placeholder repository (only contains `.git`, `.gitignore`, `README.md`). No active code.

### 2.3 Technology Stack

| Layer | Technology |
|---|---|
| Backend | NestJS 11, TypeORM 0.3, PostgreSQL 17, CQRS pattern |
| Frontend | React 19, Vite 7, Tailwind CSS 4, HeroUI, Zustand, TanStack Query |
| Auth | JWT + Keycloak OIDC (PKCE), Passport.js |
| Infrastructure | Docker, Kubernetes (OpenShift), Istio Service Mesh |
| Runtime | Bun (package manager), Node.js 22 |
| Quality | SonarQube, ESLint, Prettier, Jest/Vitest, Playwright |
| Trading | FNZ/Tapico API integration |
| Data Sync | AWS Redshift Serverless (SUS8 datalake) |

---

## 3. Database Ownership Model

> [!CAUTION]
> **Critical rule**: `ms-robo-admin` is the **sole schema owner**. All entity definitions, migrations, and schema changes originate here. `ms-robo-web` is a schema consumer — it receives synced entity files but **never creates migrations**.

```
ms-robo-admin (Schema Owner)          ms-robo-web (Consumer)
├── entities/ (source of truth)  ──►  ├── entities/ (synced copy)
├── migrations/ (13 migrations)       ├── (no migrations)
├── seeds/                            └── repositories/
└── repositories/
```

- **Sync command**: `cd ms-robo-admin && bun run db:sync`
- **Verify sync**: `cd ms-robo-admin && bun run db:sync:check`

---

## 4. Authentication Architecture

### 4.1 Two Auth Flows

**Traditional Login** (username/password):
```
Client → POST /auth/login → Backend validates → JWT tokens returned
```

**Keycloak SSO (PKCE Flow)**:
1. Frontend generates PKCE (codeVerifier + codeChallenge)
2. Redirect to Keycloak authorize endpoint
3. User authenticates at Keycloak
4. Keycloak redirects to `/auth/callback` with authorization code
5. Frontend sends code + codeVerifier to backend
6. Backend exchanges code with Keycloak for tokens
7. Backend returns JWT tokens + user info

### 4.2 Token Management

| Token | TTL | Notes |
|---|---|---|
| Access Token | 1 day (configurable) | JWT |
| Refresh Token | 30 days | JWT |
| Auto-refresh | On 401 | Request queuing mechanism |
| Admin UI prefix | `admin-` | e.g., `admin-accessToken` in localStorage |
| Client UI prefix | `portal-` | e.g., `portal-accessToken` in localStorage |

---

## 5. RBAC Model

### 5.1 Roles

| Role | Key | Description |
|---|---|---|
| System Administrator | `SYSTEM_ADMINISTRATOR` | Full platform access |
| Back Office / PM | `BACK_OFFICE_USER` | Portfolio management, approvals |
| Staff | `STAFF` | Limited admin operations |
| Trading Representative | `TRADING_REPRESENTATIVE` | Client impersonation, risk profiles |
| Client / User | `USER` | Self-service portfolio & requests |

### 5.2 Permission Format
`resource:action` with scopes: `global > company > branch > own`

### 5.3 Guards
- `JwtAuthGuard` — Global (all endpoints require JWT unless `@Public()`)
- `@Roles(RoleEnum.Admin)` — Role-based restriction
- `@RequirePermission('resource:action')` — Fine-grained permission

---

## 6. External Integrations

| Adapter | Service | Purpose |
|---|---|---|
| **FNZ/Tapico** | Both backends | Trading order execution & settlement (mock mode available) |
| **SUS8 Redshift** | ms-robo-admin | User data sync from datalake (cron: 2 AM daily) |
| **Keycloak Admin** | ms-robo-admin | User provisioning, role management |
| **Keycloak OIDC** | ms-robo-web | SSO login (PKCE authorization code exchange) |
| **Onboarding API** | ms-robo-admin | User registration via iZeno service |

---

## 7. Infrastructure & Deployment

### 7.1 Docker Compose Services

| Service | Image | Port | Purpose |
|---|---|---|---|
| PostgreSQL | postgres:17.5-alpine | 5433:5432 | Shared DB |
| SonarQube | sonarqube:lts-community | 9100:9000 | Code quality |
| Keycloak | quay.io/keycloak/keycloak:26.2 | 8080:8080 | SSO IdP |

### 7.2 Keycloak Test Users

| Username | Password | Role |
|---|---|---|
| admin | Admin@123 | System Administrator |
| testuser | User@123 | Client/User |
| trader | Trader@123 | Trading Representative |
| backoffice | BackOffice@123 | Back Office / PM |
| staff | Staff@123 | Staff |

### 7.3 Kubernetes Deployment

- **Environments**: UAT (`uobrobo-uat`) / Production (`uobrobo-prod`)
- **Container base**: Red Hat UBI8 (OpenShift compliant, non-root user 1001)
- **Frontends**: Nginx 1.24 serving SPA with `try_files`
- **Istio**: VirtualService + Gateway per service
- **Manifests**: `deployment/{base,uat,prod}.yaml` per repo

### 7.4 Resource Allocation

| Service | CPU Request | CPU Limit | Memory Request | Memory Limit |
|---|---|---|---|---|
| ms-robo-admin | 200m | 400m | 256Mi | 512Mi |
| ms-robo-web | 200m | 400m | 256Mi | 512Mi |
| mfe-robo-admin | 100m | 200m | 128Mi | 512Mi |
| mfe-robo-web | 100m | 200m | 128Mi | 512Mi |

---

## 8. Development Local Setup

### Access Points

| Service | URL |
|---|---|
| Admin API | http://localhost:3002 |
| Admin API Docs (Swagger) | http://localhost:3002/docs |
| Client API | http://localhost:3001 |
| Client API Docs (Swagger) | http://localhost:3001/docs |
| Admin UI | http://localhost:5173 |
| Client UI | http://localhost:5174 |
| Keycloak Admin | http://localhost:8080 |
| SonarQube | http://localhost:9100 |
| PostgreSQL | localhost:5433 |

### Git Workflow
- Conventional commits: `type(scope): message`
- Enforced by: Husky + Commitlint
- Versioning: Changesets + auto-sync to manifests
- **Important**: NO `Co-Authored-By: Claude` lines (commitlint rejects them)

# Repository Spec: ms-robo-web (Backend — Client API & Schema Consumer)

> **Version**: 1.10.1 | **Framework**: NestJS 11.1.3 | **Port**: 3001
> **Role**: Backend API for client-facing operations. **Schema consumer** — receives entity definitions from ms-robo-admin.

---

## 1. Overview

| Property | Value |
|---|---|
| Package Manager | Bun (>=1.0.0) |
| Test Runner | Jest 30 + ts-jest |
| ORM | TypeORM 0.3.25 |
| Database | PostgreSQL 17 (same DB as ms-robo-admin: `uob_portal`) |
| API Docs | http://localhost:3001/docs (Swagger) |

> [!IMPORTANT]
> Same Clean Architecture + CQRS structure as ms-robo-admin. **Key difference**: No `migrations/` directory — schema is consumed, not owned.

---

## 2. Architecture

Same layered structure as ms-robo-admin:
```
src/
├── core/
│   ├── domain/{context}/
│   └── application/{context}/
├── infrastructure/
│   ├── persistence/    # Synced entities from ms-robo-admin (NO migrations)
│   ├── external/       # JWT, Keycloak OIDC, FNZ, Passport, etc.
│   ├── adapters/
│   ├── config/
│   └── logger/
├── presentation/
│   ├── http/{context}/
│   └── modules/
├── shared/
└── types/
```

Same path aliases (`@core/*`, `@infrastructure/*`, `@persistence/*`, `@presentation/*`, `@shared/*`, `@test/*`).

---

## 3. Domain Contexts (14 Application Contexts)

| # | Domain | Purpose |
|---|---|---|
| 1 | **Identity** | Client authentication, SSO (Keycloak OIDC), sessions |
| 2 | **Authorization** | Permission verification |
| 3 | **Account** | Client account queries |
| 4 | **Client** | Client profile management |
| 5 | **Portfolio** | Portfolio viewing, strategy updates |
| 6 | **Portfolio Request** | Portfolio change request submission & confirmation |
| 7 | **Portfolio Template** | Template retrieval |
| 8 | **Questionnaire** | Risk profile questionnaire submission |
| 9 | **Funding Request** | Funding request submission |
| 10 | **Withdraw Request** | Withdrawal request submission |
| 11 | **Trading** | Order placement, status polling |
| 12 | **TR** | Trading Representative features (client impersonation) |
| 13 | **Instrument** | (shared) |
| 14 | **Shared** | Common utilities |

### Key Difference from ms-robo-admin
- **No User Sync** context (SUS8 Redshift integration is admin-only)
- **Has TR context** (Trading Representative impersonation)
- **SSO via Keycloak OIDC** (not Keycloak Admin API)

---

## 4. API Endpoints (12 Controllers)

### Authentication
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/v1/auth/login` | Traditional login |
| POST | `/v1/auth/refresh` | Token refresh |
| POST | `/v1/auth/logout` | Logout |
| POST | `/v1/auth/sso/callback` | SSO callback (Keycloak OIDC) |
| POST | `/v1/auth/sso/logout` | SSO logout |
| GET | `/v1/auth/me` | Current user info |

### Accounts
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/accounts` | List client accounts |
| GET | `/v1/accounts/:id` | Get account detail |
| GET | `/v1/accounts/:id/valuation-history` | Valuation history |
| PUT | `/v1/accounts/:id/bank-info` | Update bank info |

### Portfolios
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/portfolios` | List portfolios |
| GET | `/v1/portfolios/:id` | Get portfolio |
| PUT | `/v1/portfolios/:id/strategy` | Update strategy |

### Portfolio Requests
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/v1/portfolio-requests` | Submit request |
| GET | `/v1/portfolio-requests` | List requests |
| PUT | `/v1/portfolio-requests/:id/confirm` | Confirm request (client-side) |

### Questionnaires
| Method | Endpoint |
|---|---|
| GET | `/v1/questions` |
| POST | `/v1/submissions` |
| GET | `/v1/submissions/:id` |

### Withdraw Requests
| Method | Endpoint |
|---|---|
| POST | `/v1/withdraw-requests` |
| GET | `/v1/withdraw-requests` |

### Funding Requests
| Method | Endpoint |
|---|---|
| POST | `/v1/funding-requests` |
| GET | `/v1/funding-requests` |

### Orders (Trading)
| Method | Endpoint |
|---|---|
| POST | `/v1/orders` |
| GET | `/v1/orders/:id/status` |

### Trading Representative (TR)
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/v1/tr/risk-profile-requests` | Submit risk profile on behalf of client |
| POST | `/v1/tr/strategy-change-requests` | Submit strategy change on behalf of client |
| GET | `/v1/tr/accounts` | List TR's client accounts |

### Other
| Method | Endpoint |
|---|---|
| GET | `/v1/clients` |
| POST/GET | `/v1/files/upload`, `/v1/files/:id` |
| GET | `/health` |

---

## 5. External Integrations

| Adapter | Purpose |
|---|---|
| **Keycloak OIDC** | SSO login — exchanges authorization code for tokens |
| **FNZ/Tapico** | Order execution (mock mode available) |
| **JWT/Passport** | JWT, Refresh, Local, Anonymous strategies |
| **Bcrypt** | Password hashing |
| **Database Storage** | File storage backend |
| **Notifications** | Portfolio request notifications |

> [!NOTE]
> Unlike ms-robo-admin, this repo does NOT have:
> - Keycloak Admin API (no user provisioning)
> - SUS8 Redshift (no data sync)
> - Onboarding API (no user registration)

---

## 6. SSO Integration (Keycloak OIDC)

**Backend flow** (receives authorization code from frontend):
1. Frontend sends `code` + `codeVerifier` + `redirectUri` to `/v1/auth/sso/callback`
2. Backend exchanges `code` with Keycloak using `codeVerifier` (PKCE)
3. Keycloak returns tokens
4. Backend returns JWT tokens + user info

**Keycloak config variables**:
| Variable | Default |
|---|---|
| `KEYCLOAK_OIDC_BASE_URL` | — |
| `KEYCLOAK_OIDC_REALM` | `uobkh` |
| `KEYCLOAK_OIDC_CLIENT_ID` | `robo-web-confidential` |
| `KEYCLOAK_OIDC_CLIENT_SECRET` | — |
| `KEYCLOAK_OIDC_REDIRECT_URI` | — |

---

## 7. Key Environment Variables

| Variable | Default | Notes |
|---|---|---|
| `APP_PORT` | 3001 | Client API port |
| `DATABASE_HOST` | localhost | (note: different var name from admin) |
| `DATABASE_PORT` | 5433 | |
| `DATABASE_USERNAME` | postgres | |
| `DATABASE_PASSWORD` | postgres | |
| `DATABASE_NAME` | uob_portal | Same DB as admin |
| `AUTH_JWT_SECRET` | — | **Must match** ms-robo-admin |
| `AUTH_REFRESH_SECRET` | — | **Must match** ms-robo-admin |
| `FNZ_USE_MOCK` | true | |
| `TEST_DB_HOST` | localhost | E2E test DB |
| `TEST_DB_PORT` | 5434 | Separate port for tests |

> [!WARNING]
> JWT secrets **must be identical** between ms-robo-admin and ms-robo-web since they share the same user base and tokens.

---

## 8. Key Scripts

```bash
bun install              # Install dependencies
bun run start:dev        # Dev server with hot reload
bun run build            # Production build
bun run test             # Unit tests (Jest + ts-jest)
bun run test:cov         # Coverage report
bun run lint             # ESLint

# E2E tests (requires Docker containers)
bun run pretest:e2e      # Start test containers (postgres on 5434)
bun run test:e2e         # Run E2E tests
bun run posttest:e2e     # Stop test containers

# Quality
bun run sonar            # SonarQube analysis
bun run changeset        # Create changeset
bun run version:bump     # Bump version + sync to manifests
```

---

## 9. Key Differences from ms-robo-admin

| Aspect | ms-robo-admin | ms-robo-web |
|---|---|---|
| Role | Schema Owner | Schema Consumer |
| Port | 3002 | 3001 |
| Migrations | 13 migration files | None |
| Entity sync | Source of truth | Receives copies |
| Controllers | 20 controllers | 12 controllers |
| User Sync (SUS8) | ✅ | ❌ |
| Keycloak Admin | ✅ (provisioning) | ❌ |
| Keycloak OIDC | ❌ | ✅ (SSO for clients) |
| Onboarding API | ✅ | ❌ |
| TR Features | Admin-side TR mgmt | Client-impersonation |
| Test transform | @swc/jest | ts-jest |

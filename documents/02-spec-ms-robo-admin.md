# Repository Spec: ms-robo-admin (Backend — Admin API & Schema Owner)

> **Version**: 1.10.0 | **Framework**: NestJS 11.1.3 | **Port**: 3002
> **Role**: Backend API for admin operations. **Sole schema owner** for all database entities and migrations.

---

## 1. Overview

| Property | Value |
|---|---|
| Package Manager | Bun (>=1.0.0) |
| Test Runner | Jest 30 + @swc/jest |
| ORM | TypeORM 0.3.25 |
| Database | PostgreSQL 17 (port 5433) |
| API Docs | http://localhost:3002/docs (Swagger) |
| DB Name | `uob_portal` |

---

## 2. Architecture: Clean Architecture + CQRS

```
src/
├── core/
│   ├── domain/{context}/          # Entities, value objects, domain errors
│   └── application/{context}/     # Commands, queries, handlers, ports
├── infrastructure/
│   ├── persistence/               # TypeORM entities, repos, migrations, mappers
│   ├── external/                  # Adapters: JWT, Keycloak, FNZ, SUS8, etc.
│   ├── adapters/                  # Infrastructure adapters
│   ├── config/                    # 8 configuration modules
│   └── logger/                    # Pino logging
├── presentation/
│   ├── http/{context}/            # Controllers, DTOs, guards, decorators
│   └── modules/                   # NestJS feature modules (16 modules)
├── shared/                        # Constants (Symbol tokens), shared DTOs, utils
└── types/                         # Global type definitions
```

### Path Aliases (tsconfig.json)
| Alias | Maps To |
|---|---|
| `@core/*` | `src/core/*` |
| `@infrastructure/*` | `src/infrastructure/*` |
| `@persistence/*` | `src/infrastructure/persistence/*` |
| `@presentation/*` | `src/presentation/*` |
| `@shared/*` | `src/shared/*` |
| `@test/*` | `test/*` |

### Dependency Injection Pattern
Uses **Symbol tokens**:
```typescript
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
// Wired as: { provide: USER_REPOSITORY, useExisting: UserRepositoryAdapter }
```

---

## 3. Domain Contexts (13 Domains)

| # | Domain | Purpose | Key Operations |
|---|---|---|---|
| 1 | **Identity** | User authentication & sessions | Login, logout, token refresh, SSO |
| 2 | **Authorization** | RBAC with permission scoping | Role assignment, permission checks |
| 3 | **Account** | Client account management | CRUD, account groups, bank info |
| 4 | **Client** | Client information | Client profiles, contacts, branches |
| 5 | **Portfolio** | Investment portfolios | Create, update strategy, risk levels |
| 6 | **Portfolio Request** | Portfolio change workflows | Submit, approve, reject requests |
| 7 | **Portfolio Template** | Model portfolio templates | Template management, risk mapping |
| 8 | **Questionnaire** | Risk profiling questionnaires | Questions, answers, scoring, submissions |
| 9 | **Funding Request** | Fund deposit workflows | Submit, approve, track deposits |
| 10 | **Withdraw Request** | Fund withdrawal workflows | Submit, approve, balance validation |
| 11 | **Trading** | Order execution & holdings | Orders, holdings, valuations, snapshots |
| 12 | **Instrument** | Securities & pricing | Instruments, currencies, prices |
| 13 | **User Sync** | SUS8/Redshift integration | Automated user sync pipeline |

### Domain Layer Structure (`src/core/domain/`)
```
domain/
├── account/
├── authorization/
├── funding-request/
├── identity/
├── instrument/
├── portfolio/
├── portfolio-request/
├── portfolio-template/
├── questionnaire/
├── shared/
├── trading/
└── withdraw-request/
```

### Application Layer Structure (`src/core/application/`)
```
application/
├── account/
├── authorization/
├── client/
├── funding-request/
├── identity/
├── instrument/
├── portfolio/
├── portfolio-request/
├── portfolio-template/
├── questionnaire/
├── shared/
├── trading/
├── user-sync/
└── withdraw-request/
```

---

## 4. Database: 52 Entities

### Entity Categories

**Core Identity & Auth:**
- `user`, `session`
- `role`, `role-permission`

**Account & Organization:**
- `account`, `account-group`, `client`, `client-account`, `account-request`
- `company`, `agent`, `branch`, `contact`, `tr-code`, `tr-code-account`, `tr-code-client`

**Portfolio:**
- `portfolio`, `portfolio-detail`, `goal`

**Questionnaire:**
- `question`, `question-answer`, `question-submission`, `question-condition`

**Instrument:**
- `instrument`, `currency`, `price`

**Holdings:**
- `account-holding`, `account-movement`, `account-balance`, `currency-rate`, `corporate-action`

**Files:**
- `file-attachment`

**Reference:**
- `country`, `public-holiday`

**System:**
- `parameter`, `profile-number`, `field-property`, `audit-log`

**Import Staging (11 entities):**
- `imp-account`, `imp-client`, `imp-agent`, `imp-acc-holding`, `imp-acc-movement`, `imp-acc-balance`, `imp-instrument`, `imp-exch-rate`, `imp-acc-settlement`, `import-batch`, `import-batch-detail`

### Entity Relationships (ER Summary)

```
User ──< Session
User ──< RolePermission >── Role
Client ──< ClientAccount >── Account
Account ──< AccountGroup
Account ──< AccountHolding
Account ──< AccountMovement
Account ──< AccountBalance
User ──< Portfolio                       (portfolio.user_id — one user may have many; only one is_primary = true. NOTE: divergence from UTrade Robo handover spec which linked Portfolio to Account; the current schema has no portfolio.account_id. See migration 1773047833410-AddUserIdStatusIsPrimaryToPortfolio.)
Company ──< Portfolio                    (portfolio.company_id)
Agent ──? Portfolio                      (portfolio.agent_id, nullable)
Portfolio ──< PortfolioDetail
Portfolio ── Goal
Portfolio ──? QuestionSubmission (nullable FK)
QuestionSubmission ──< QuestionAnswer >── Question
Question ──< QuestionCondition
Account ──< AccountRequest (funding/withdraw/portfolio)
AccountRequest ──? FileAttachment
Company ──< Branch
Branch ──< Agent
Agent ──< TrCode
TrCode ──< TrCodeAccount >── Account
TrCode ──< TrCodeClient >── Client
Instrument ──< Price
Currency ──< CurrencyRate
ImportBatch ──< ImportBatchDetail
```

### Persistence Layer Structure
```
infrastructure/persistence/
├── adapters/         # Repository adapters (implement ports)
├── config/           # data-source.ts (TypeORM config)
├── entities/         # 14 subdirectories (52 entity files)
│   ├── account/
│   ├── authorization/
│   ├── base/         # Base entity classes
│   ├── enums/        # Status enums, type enums
│   ├── files/
│   ├── holdings/
│   ├── identity/
│   ├── import/
│   ├── instrument/
│   ├── organization/
│   ├── portfolio/
│   ├── questionnaire/
│   ├── reference/
│   └── system/
├── mappers/          # Domain ↔ Persistence mappers
├── migrations/       # 13 migration files
├── repositories/     # TypeORM repository implementations
├── seeds/            # Initial data seeders
└── transformers/     # Data transformers
```

### Migrations (13 files)
All in `src/infrastructure/persistence/migrations/`:
1. `1764699128757-migration.ts` (80KB — initial schema)
2. `1764701694294-migration.ts`
3. `1764707702177-migration.ts`
4. `1764732975783-migration.ts`
5. `1766668366857-migration.ts`
6. `1766672273158-migration.ts`
7. `1769416876981-migration.ts`
8. `1772142966005-migration.ts`
9. `1772184717430-migration.ts`
10. `1773047833410-AddUserIdStatusIsPrimaryToPortfolio.ts`
11. `1773304590852-migration.ts`
12. `1773827399990-migration.ts`
13. `1774250955347-migration.ts`

---

## 5. API Endpoints (20 Controllers)

### Identity & Auth
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/v1/auth/login` | Login |
| POST | `/v1/auth/refresh` | Token refresh |
| POST | `/v1/auth/logout` | Logout |
| GET | `/v1/auth/me` | Current user |

### Users
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/users` | List users |
| GET | `/v1/users/:id` | Get user |
| POST | `/v1/users` | Create user |
| PATCH | `/v1/users/:id` | Update user |
| DELETE | `/v1/users/:id` | Delete user |

### Clients
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/clients` | List clients |
| GET | `/v1/clients/:id` | Get client |
| POST | `/v1/clients` | Create client |
| PATCH | `/v1/clients/:id` | Update client |

### Account Groups
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/account-groups` | List |
| GET | `/v1/account-groups/:id` | Get |
| POST | `/v1/account-groups` | Create |
| PATCH | `/v1/account-groups/:id` | Update |

### Portfolios
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/portfolios` | List |
| GET | `/v1/portfolios/:id` | Get |
| PUT | `/v1/portfolios/:id` | Update |
| PATCH | `/v1/portfolios/:id/approve` | Approve |

### Portfolio Templates
| Method | Endpoint |
|---|---|
| GET | `/v1/portfolio-templates` |
| GET | `/v1/portfolio-templates/:id` |

### Portfolio Requests
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/portfolio-requests` | List |
| GET | `/v1/portfolio-requests/:id` | Get |
| POST | `/v1/portfolio-requests` | Create |
| PUT | `/v1/portfolio-requests/:id/approve` | Approve |
| PUT | `/v1/portfolio-requests/:id/reject` | Reject |
| GET | `/v1/portfolio-requests/pending-approvals` | Pending list |

### Questionnaires
| Method | Endpoint |
|---|---|
| GET/POST | `/v1/questionnaires` |
| GET | `/v1/questionnaires/:id` |
| GET | `/v1/client-risk-profiles` |
| PUT | `/v1/client-risk-profiles/:id` |

### Funding Requests
| Method | Endpoint |
|---|---|
| GET/POST | `/v1/funding-requests` |
| GET | `/v1/funding-requests/:id` |
| PUT | `/v1/funding-requests/:id/approve` |
| GET | `/v1/funding-requests/pending-approvals` |

### Withdraw Requests
| Method | Endpoint |
|---|---|
| GET/POST | `/v1/withdraw-requests` |
| GET | `/v1/withdraw-requests/:id` |
| PUT | `/v1/withdraw-requests/:id/approve` |
| GET | `/v1/withdraw-requests/pending-approvals` |

### Trading & Holdings
| Method | Endpoint |
|---|---|
| GET/POST | `/v1/orders` |
| GET | `/v1/admin/orders` |
| GET | `/v1/admin/holdings` |
| GET | `/v1/admin/valuations` |

### Trading Representative
| Method | Endpoint |
|---|---|
| GET | `/v1/tr/accounts` |
| POST | `/v1/tr/risk-profile-requests` |
| POST | `/v1/tr/strategy-change-requests` |

### Other
| Method | Endpoint |
|---|---|
| GET/POST/PATCH | `/v1/roles` |
| GET | `/v1/instruments`, `/v1/instruments/:id` |
| POST/GET | `/v1/files/upload`, `/v1/files/:id` |
| GET | `/health` |

---

## 6. External Integrations

### 6.1 Integration Adapters (`src/infrastructure/external/`)

| Directory | Purpose | Config |
|---|---|---|
| `bcrypt/` | Password hashing | Built-in |
| `database-storage/` | File storage backend | `DATABASE_STORAGE_MAX_SIZE` |
| `fnz/` | FNZ/Tapico trading | `FNZ_AUTH_URL`, `FNZ_RESOURCE_URL`, mock mode |
| `id-generator/` | Unique ID generation | Internal |
| `jwt/` | JWT token management | `AUTH_JWT_SECRET` |
| `keycloak/` | Keycloak admin API | `KEYCLOAK_ADMIN_*` vars |
| `notification/` | Portfolio request notifications | Internal |
| `onboarding/` | iZeno user registration | `ONBOARDING_API_BASE_URL` |
| `passport/` | Auth strategies (JWT, Refresh, Local, Anonymous) | Passport.js |
| `storage/` | File storage | Internal |
| `sus8/` | SUS8 Redshift data sync | `SUS8_REDSHIFT_*` vars |

### 6.2 Configuration Modules (`src/infrastructure/config/`)
- `app/` — Application config
- `auth/` — JWT & auth config
- `fnz/` — FNZ/Tapico config
- `holdings/` — Holdings config
- `keycloak/` — Keycloak config
- `onboarding/` — Onboarding API config
- `storage/` — Storage config
- `sus8/` — SUS8 Redshift config

---

## 7. NestJS Feature Modules (16 modules)

Located in `src/presentation/modules/`:

| Module | File |
|---|---|
| Account | `account.module.ts` |
| Authorization | `authorization.module.ts` |
| Client | `client.module.ts` |
| Files | `files.module.ts` |
| Funding Request | `funding-request.module.ts` |
| Health | `health.module.ts` |
| Identity | `identity.module.ts` (5.5KB — largest) |
| Instrument | `instrument.module.ts` |
| Portfolio | `portfolio.module.ts` |
| Portfolio Request | `portfolio-request.module.ts` |
| Portfolio Template | `portfolio-template.module.ts` |
| Questionnaire | `questionnaire.module.ts` |
| Trading | `trading.module.ts` (5.2KB) |
| User Sync | `user-sync.module.ts` |
| Withdraw Request | `withdraw-request.module.ts` |

---

## 8. Key Environment Variables

| Variable | Default | Required | Description |
|---|---|---|---|
| `NODE_ENV` | development | Yes | Environment mode |
| `APP_PORT` | 3002 | Yes | API port |
| `DB_HOST` | localhost | Yes | PostgreSQL host |
| `DB_PORT` | 5433 | Yes | PostgreSQL port |
| `DB_USER` | postgres | Yes | Database user |
| `DB_PASSWORD` | postgres | Yes | Database password |
| `DB_NAME` | uob_portal | Yes | Database name |
| `DATABASE_SYNCHRONIZE` | false | Yes | TypeORM sync (**never true in prod**) |
| `AUTH_JWT_SECRET` | — | Yes | JWT signing key (min 32 chars) |
| `AUTH_REFRESH_SECRET` | — | Yes | Refresh token signing key |
| `FNZ_USE_MOCK` | true | No | Use mock trading adapter |
| `SUS8_SYNC_ENABLED` | false | No | Enable auto user sync |
| `SUS8_SYNC_CRON` | `0 0 2 * * *` | No | Sync schedule (2 AM daily) |

---

## 9. Key Scripts

```bash
bun install              # Install dependencies
bun run start:dev        # Dev server with hot reload
bun run build            # Production build
bun run test             # Unit tests (Jest + SWC)
bun run test:cov         # Coverage report
bun run lint             # ESLint

# Database
bun run db:generate      # Generate migration from entity changes
bun run db:migrate       # Run pending migrations
bun run db:revert        # Revert last migration
bun run db:sync          # Sync entities to ms-robo-web
bun run db:sync:check    # Verify sync status
bun run seed:run         # Seed initial data

# User Sync
bun run sync:sus8        # Manual user sync from Redshift

# Quality
bun run sonar            # SonarQube analysis
bun run changeset        # Create changeset
bun run version:bump     # Bump version + sync to manifests
```

---

## 10. CQRS Pattern — Adding New Features

1. Create **command/query** class: `src/core/application/{context}/commands/{action}/{action}.command.ts`
2. Create **handler**: `src/core/application/{context}/commands/{action}/{action}.handler.ts`
3. Create **result type** (optional): `.../{action}/{action}.result.ts`
4. Register handler in feature module's `handlers` array
5. Create **controller endpoint**: `src/presentation/http/{context}/controllers/`
6. Create **DTOs**: `src/presentation/http/{context}/dto/`
7. For **new entities**: start in ms-robo-admin → create entity → migration → sync to ms-robo-web

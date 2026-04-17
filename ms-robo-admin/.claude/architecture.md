# ms-robo-admin — Architecture

**Audience**: new engineers onboarding + architects reviewing the design.
**Scope**: `ms-robo-admin` backend only. External systems appear as boundaries.
**Stance**: describes the system as-is, not aspirational.

This document has two parts:

- **Part A — High-Level Design (HLD)**: purpose, context, containers, domain map, request lifecycle.
- **Part B — Low-Level Design (LLD)**: Clean-Architecture class model, CQRS wiring, data model (ER), key sequence diagrams, cross-cutting concerns.

---

# Part A — High-Level Design

## A1. Purpose

`ms-robo-admin` is the backend API powering the **admin portal** of a wealth-management / robo-advisory platform. It is the operational cockpit for internal staff — Back Office, System Administrators, Trading Representatives, Portfolio Managers — supervising client onboarding, risk profiling, portfolio construction, funding/withdrawal approvals, and order execution against an external custodian (FNZ).

It is the **admin sibling** of a separate client-facing service (`robo-api`). Regular `User`-role requests are explicitly rejected here (see `AdminOnlyGuard`) and belong on `robo-api`.

## A2. System Context (C4 Level 1)

```mermaid
flowchart LR
    admin[Admin Staff<br/>Back Office / SysAdmin /<br/>TR / Portfolio Mgr]
    subgraph External
        kc[Keycloak<br/>Identity / SSO]
        sus8[SUS8<br/>User master data]
        fnz[FNZ<br/>Custodian / OMS]
        notif[Notification<br/>Email / in-app]
        storage[Object Storage<br/>Attachments]
    end
    api([ms-robo-admin<br/>Admin API])
    db[(PostgreSQL)]
    roboapi([robo-api<br/>Client-facing API])

    admin -->|HTTPS + JWT| api
    api --> kc
    api -->|pull sync| sus8
    api -->|place orders| fnz
    api --> notif
    api --> storage
    api --- db
    api -. shares DB / domain .- roboapi
```

**Boundaries**:
- `ms-robo-admin` and `robo-api` share the same Postgres database and domain model but expose disjoint HTTP surfaces; admin vs. end-user.
- Keycloak is the identity authority; JWTs are validated, not issued, here.
- SUS8 is the source of truth for user master data; `ms-robo-admin` pulls on a schedule.
- FNZ is the custodian — actual order execution happens there; this service submits orders.

## A3. Container View (C4 Level 2)

```mermaid
flowchart TB
    subgraph msroboadmin[ms-robo-admin process - NestJS]
        direction TB
        http[HTTP Layer<br/>Controllers + DTOs + Swagger]
        guards[Global Guards<br/>JwtAuthGuard → AdminOnlyGuard → PermissionGuard]
        bus[CQRS Bus<br/>CommandBus / QueryBus / EventBus]
        handlers[Handlers<br/>one per Command / Query]
        ports[Ports<br/>abstract classes]
        adapters[Adapters<br/>TypeORM / HTTP / crypto / storage]
        filter[Domain Exception Filter]
        sched[Scheduler<br/>cron / interval]
        log[Pino Logger + pino-http]
        i18n[i18n]
        health[Health / Terminus]
    end
    http --> guards --> bus --> handlers --> ports --> adapters
    handlers -.throws.-> filter
    sched -.triggers.-> handlers
    http -.logs.-> log
    http -.resolves msgs.-> i18n
```

**Runtime characteristics**:
- Single Node.js process, single event loop, CQRS dispatched in-process (no message broker).
- Stateless — all state lives in Postgres + external systems.
- Versioned URIs (`/v1/...`), global prefix from config.
- Swagger UI exposed for API introspection.

## A4. Business Domain Map

```mermaid
flowchart TB
    subgraph Identity_and_Access
        identity[identity<br/>users, sessions]
        authz[authorization<br/>roles, role-permissions]
    end
    subgraph Organization
        org[organization<br/>company / branch / agent / contact]
    end
    subgraph Client_Onboarding
        client[client<br/>investor profile]
        questionnaire[questionnaire<br/>risk profile]
        usersync[user-sync<br/>SUS8 scheduled pull]
    end
    subgraph Portfolios
        portfolio[portfolio<br/>portfolios, details, goals]
        ptemplate[portfolio-template<br/>reusable allocations]
        prequest[portfolio-request<br/>open/close/rebalance]
    end
    subgraph Trading_and_Holdings
        instrument[instrument<br/>catalog + prices]
        trading[trading<br/>orders to FNZ]
        account[account<br/>brokerage accounts]
        holdings[holdings<br/>balances / movements]
    end
    subgraph Cashflow
        funding[funding-request<br/>deposits]
        withdraw[withdraw-request<br/>withdrawals]
    end

    usersync --> identity
    authz --> identity
    client --> identity
    client --> questionnaire
    questionnaire --> portfolio
    portfolio --> ptemplate
    portfolio --> instrument
    portfolio --> prequest
    trading --> portfolio
    trading --> instrument
    trading --> holdings
    holdings --> account
    funding --> account
    withdraw --> account
```

**Domain responsibilities (one-liners)**:

| Domain | Responsibility |
|---|---|
| `identity` | Admin / staff / client user records inside this service; credentials; sessions. |
| `authorization` | Role + role-permission model; drives `PermissionGuard`. |
| `client` | Investor profile from the admin perspective — KYC data, linked user, linked accounts. |
| `questionnaire` | Risk-profile questionnaire: definitions, submissions, scoring → feeds portfolio `riskLevel`. |
| `portfolio` | Investable containers with lifecycle (`draft` → `active` → `rebalancing` → `closed`), `isPrimary`, `riskLevel`. |
| `portfolio-template` | Reusable target-allocation blueprints. |
| `portfolio-request` | Admin-approval workflow for portfolio lifecycle events. |
| `instrument` | Tradable asset catalog + prices. |
| `trading` | Order placement against FNZ. |
| `account` | Brokerage / cash accounts; groups; client ↔ account mapping. |
| (holdings) | Balance / holding / movement records per account. |
| `funding-request` | Client deposit requests — admin review & approval. |
| `withdraw-request` | Client withdrawal requests — mirror of funding. |
| `user-sync` | Scheduled + on-demand pull from SUS8 into local identity. |

**Important shared primitive — `AccountRequest`**: `funding-request`, `withdraw-request`, and `portfolio-request` all persist through a single polymorphic `account_requests` table, discriminated by `request_type` with a `jsonb` payload. One table, three workflows at the application layer. Covered in LLD §B4.

## A5. Request Lifecycle (macro)

```mermaid
sequenceDiagram
    autonumber
    participant C as Admin UI
    participant G as Global Guards
    participant Ctrl as Controller
    participant Bus as Command/Query Bus
    participant H as Handler
    participant P as Port (abstract)
    participant A as Adapter (TypeORM / HTTP)
    participant F as DomainExceptionFilter
    participant L as Pino

    C->>G: HTTPS + Bearer JWT
    G->>G: JwtAuthGuard verify
    G->>G: AdminOnlyGuard (role in allowed set?)
    G->>G: PermissionGuard (has @RequirePermission?)
    alt guard fails
        G-->>C: 401 / 403
    else guard ok
        G->>Ctrl: forward with req.user
        Ctrl->>Bus: dispatch Command or Query DTO
        Bus->>H: execute
        H->>P: port call
        P->>A: adapter impl
        A-->>H: data
        alt business rule broken
            H->>F: throw DomainException
            F-->>C: mapped HTTP status + body
        else happy
            H-->>Ctrl: result
            Ctrl-->>C: 200 + response DTO
        end
    end
    Ctrl-->>L: request log
```

---

# Part B — Low-Level Design

## B1. Tech Stack (detail)

| Concern | Library |
|---|---|
| Framework | `@nestjs/common` `@nestjs/core` `@nestjs/platform-express` |
| CQRS | `@nestjs/cqrs` (CommandBus, QueryBus, EventBus) |
| Scheduling | `@nestjs/schedule` |
| Rate limit | `@nestjs/throttler` |
| Health | `@nestjs/terminus` |
| Auth | `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `passport-local`, `passport-anonymous`, `bcryptjs` |
| Persistence | `@nestjs/typeorm`, `typeorm`, `pg` |
| Validation | `class-validator`, `class-transformer` (global `ValidationPipe`) |
| API docs | `@nestjs/swagger` |
| Logging | `nestjs-pino`, `pino-http`, `pino-pretty` |
| i18n | `nestjs-i18n` |
| Numerics | `decimal.js` |
| Phone | `libphonenumber-js` |
| Reports | `exceljs`, `pdfkit`, `csv-writer` |
| Runtime | Node.js; package manager **bun ≥ 1.0** |

## B2. Layer Structure (source tree)

```
src/
├── core/
│   ├── domain/           # Entities, value objects, domain services, domain exceptions
│   └── application/      # Commands, Queries, Handlers, Port interfaces
├── infrastructure/
│   ├── config/           # Typed config factories (@nestjs/config)
│   ├── external/         # Adapters: bcrypt, jwt, keycloak, sus8, fnz,
│   │                     #           passport, storage, notification, onboarding,
│   │                     #           id-generator, database-storage
│   ├── persistence/      # TypeORM entities, repositories, mappers,
│   │                     # migrations, seeds, adapters, transformers
│   ├── adapters/         # Withdrawal/funding external adapters
│   └── logger/           # Pino module
├── presentation/
│   ├── http/             # Controllers, DTOs, guards, filters, decorators
│   └── modules/          # One NestJS module per domain, wires CQRS + adapters
├── shared/
│   ├── constants/        # Symbol injection tokens, permissions, role enums
│   ├── exceptions/       # DomainException, ApplicationException base classes
│   ├── dto/              # Cross-domain DTOs
│   ├── utils/            # Cross-cutting utilities
│   └── types/            # Legacy types
└── main.ts               # Bootstrap
```

**Path aliases** (`tsconfig.json`): `@core/*`, `@infrastructure/*`, `@persistence/*`, `@presentation/*`, `@shared/*`, `@test/*`.

## B3. Clean Architecture + CQRS Class Model

```mermaid
classDiagram
    class Controller {
        -commandBus: CommandBus
        -queryBus: QueryBus
        +route(dto, user) Promise~DtoOut~
    }
    class Command {
        <<DTO>>
    }
    class Query {
        <<DTO>>
    }
    class CommandHandler~TCmd~ {
        <<@CommandHandler(TCmd)>>
        +execute(cmd) Promise~T~
    }
    class QueryHandler~TQry~ {
        <<@QueryHandler(TQry)>>
        +execute(q) Promise~T~
    }
    class Port {
        <<abstract>>
        +method()
    }
    class RepositoryAdapter {
        -dataSource: DataSource
        +method() concrete
    }
    class ExternalAdapter {
        -httpClient
        +method() concrete
    }
    class DomainEntity {
        +businessMethod()
    }
    class DomainException
    class TypeOrmEntity {
        <<@Entity>>
    }
    class Mapper {
        +toDomain(e) DomainEntity
        +toPersistence(d) TypeOrmEntity
    }

    Controller --> Command : dispatches
    Controller --> Query : dispatches
    Command --> CommandHandler : routed by bus
    Query --> QueryHandler : routed by bus
    CommandHandler --> Port : depends on
    QueryHandler --> Port : depends on
    Port <|.. RepositoryAdapter : implements
    Port <|.. ExternalAdapter : implements
    RepositoryAdapter --> Mapper
    Mapper --> TypeOrmEntity
    Mapper --> DomainEntity
    CommandHandler ..> DomainException : throws
    QueryHandler ..> DomainException : throws
```

**Rules enforced by convention**:
- `core/` imports **nothing** from `infrastructure/` or `presentation/`.
- Controllers **never** call repositories directly — always via the bus.
- Ports are **abstract classes**, injected with `Symbol` tokens from `shared/constants/injection-tokens.ts`.
- TypeORM entities live only in `infrastructure/persistence/entities/`; mappers convert to/from domain objects.

## B4. Data Model (ER — key entities)

```mermaid
erDiagram
    COMPANY ||--o{ BRANCH : "has"
    BRANCH ||--o{ AGENT : "employs"
    AGENT }o--o| AGENT : "parent (hierarchy)"
    AGENT }o--o| USER : "backed by"
    CONTACT }o--o| COMPANY : "address/phone"
    CONTACT }o--o| BRANCH : ""
    CONTACT }o--o| AGENT : ""

    ROLE ||--o{ ROLE_PERMISSION : "grants"
    ROLE ||--o{ USER : "assigned to"
    COMPANY ||--o{ USER : "employs"
    CONTACT }o--o| USER : "profile"

    USER ||--o{ CLIENT : "linked to"
    CONTACT }o--o| CLIENT : "profile"
    CLIENT ||--o{ CLIENT_ACCOUNT : ""
    ACCOUNT ||--o{ CLIENT_ACCOUNT : ""
    ACCOUNT_GROUP ||--o{ ACCOUNT : "groups"
    AGENT }o--o| ACCOUNT : "services"

    ACCOUNT ||--o{ ACCOUNT_HOLDING : "holds"
    ACCOUNT ||--o{ ACCOUNT_BALANCE : "balances"
    ACCOUNT ||--o{ ACCOUNT_MOVEMENT : "movements"
    ACCOUNT ||--o{ ACCOUNT_REQUEST : "requests"
    ACCOUNT_REQUEST }o--|| USER : "requester"
    ACCOUNT_REQUEST }o--o| USER : "approver"

    PORTFOLIO }o--o| USER : "owned by"
    PORTFOLIO }o--|| COMPANY : "of"
    PORTFOLIO }o--o| AGENT : "managed by"
    PORTFOLIO ||--o{ PORTFOLIO_DETAIL : "lines"
    PORTFOLIO ||--o| GOAL : "target"
    PORTFOLIO ||--o| QUESTION_SUBMISSION : "derived from"
    PORTFOLIO_DETAIL }o--|| INSTRUMENT : ""

    INSTRUMENT ||--o{ PRICE : "priced"
    INSTRUMENT ||--o{ ACCOUNT_HOLDING : "held"
    INSTRUMENT ||--o{ ACCOUNT_MOVEMENT : "traded"

    QUESTION ||--o{ QUESTION_CONDITION : "conditional logic"
    QUESTION_SUBMISSION }o--|| USER : "by"
    QUESTION_SUBMISSION }o--o| ACCOUNT : "for"
    QUESTION_SUBMISSION ||--o{ QUESTION_ANSWER : "answers"

    CURRENCY ||--o{ CURRENCY_RATE : "rates"
    CURRENCY ||--o{ INSTRUMENT : "priced in"
```

**Table groups on disk** (`src/infrastructure/persistence/entities/`):

| Group | Tables |
|---|---|
| `organization` | `companies`, `branches`, `agents`, `contacts`, `tr_code`, `tr_code_account`, `tr_code_client` |
| `identity` | `users`, `sessions` |
| `authorization` | `roles`, `role_permissions` |
| `account` | `accounts`, `account_groups`, `account_requests`, `clients`, `client_accounts` |
| `holdings` | `account_holdings`, `account_balances`, `account_movements`, `corporate_actions`, `currency_rates` |
| `instrument` | `instruments`, `prices`, `currencies` |
| `portfolio` | `portfolios`, `portfolio_details`, `goals` |
| `questionnaire` | `questions`, `question_conditions`, `question_answers`, `question_submissions` |
| `files` | `file_attachments` |
| `system` | `audit_log`, `parameter`, `field_property`, `profile_number` |
| `reference` | `country`, `public_holiday` |
| `import` | `imp_*` staging tables for SUS8 / batch imports, plus `import_batch` / `import_batch_detail` |
| `base` | `auditable.entity.ts` (base class with created/updated audit columns) |

**Notable design choices**:

1. **Business-prefixed IDs**. Primary keys are `varchar(20)` strings like `PTF-00000001`, `USR-00000001`, `CMP-00000001`. Generated by `id-generator` adapter backed by `profile_number` counters. This is why every FK column is `varchar(20)`.
2. **Polymorphic `AccountRequest`**. `funding-request`, `withdraw-request`, and portfolio-level requests all persist in `account_requests` with `request_type` discriminator and a `jsonb` payload field. Application-level domains split them; the database unifies them. Simplifies approval workflow but requires strict `request_type` validation per domain.
3. **`QuestionSubmission` is the audit trail for risk**. `portfolios.risk_level` is denormalized for read performance, but the actual derivation lives in `question_submissions` (1:1 with portfolio). Any "why is this portfolio MEDIUM?" audit walks `portfolio → submission → answers`.
4. **`Agent` hierarchy**. `agents.parent_id` → `agents.id` models TR / sub-TR chains. Important for commission / supervision logic.
5. **`Client` vs. `User`**. `User` is anyone who can log in (staff or investor). `Client` is an investor's KYC / commercial record, optionally linked to a `User`. A client may exist without a login.
6. **Import staging (`imp_*`)**. SUS8 and batch imports land in staging tables before being reconciled into domain tables. `import-batch` tracks each run.

## B5. CQRS Wiring per Domain

Every business domain follows the same shape. Example — `portfolio`:

```
core/application/portfolio/
├── commands/
│   └── update-portfolio/
│       ├── update-portfolio.command.ts     # plain class (DTO)
│       └── update-portfolio.handler.ts     # @CommandHandler, injects PORTFOLIO_REPOSITORY
├── queries/
│   ├── get-all-portfolios/
│   │   ├── get-all-portfolios.query.ts
│   │   └── get-all-portfolios.handler.ts
│   └── ...
├── ports/
│   └── portfolio.port.ts                   # abstract class
└── index.ts

infrastructure/persistence/repositories/portfolio-request/
└── portfolio.repository.ts                 # adapter implementing PortfolioPort

presentation/http/portfolio/
├── controllers/portfolio.controller.ts     # @Get / @Post → CommandBus/QueryBus
└── dto/*.dto.ts                            # request + response DTOs with @ApiProperty

presentation/modules/portfolio.module.ts    # providers: { provide: PORTFOLIO_REPOSITORY, useClass: PortfolioRepository }
                                            # CommandHandlers, QueryHandlers
                                            # imports TypeOrmModule.forFeature([...])
```

**Adding a new command** (checklist — also applies to queries, substituting `Query`/`@QueryHandler`):

1. Add any new domain error in `core/domain/<domain>/errors/`.
2. Add port method to `core/application/<domain>/ports/<domain>.port.ts` (or new port).
3. Add `Symbol` token to `shared/constants/injection-tokens.ts` if introducing a new port.
4. Create `commands/<command-name>/` folder with `.command.ts` + `.handler.ts`.
5. Implement the adapter in `infrastructure/persistence/repositories/` (or `external/...`).
6. Add controller route + DTOs under `presentation/http/<domain>/`.
7. Register handler in `<domain>.module.ts` `CommandHandlers` array; bind port Symbol to adapter in `providers`.
8. Map new domain errors in `DomainExceptionFilter.domainExceptionStatusMap`.
9. Write migration for any schema change.
10. Unit test the handler (mock port); e2e test the route (real DB).

## B6. Key Sequence Diagrams

### B6.1 Admin updates a portfolio

```mermaid
sequenceDiagram
    autonumber
    participant UI as Admin UI
    participant Ctrl as PortfolioController
    participant QB as CommandBus
    participant H as UpdatePortfolioHandler
    participant PP as PortfolioPort
    participant PR as PortfolioRepository
    participant DB as Postgres

    UI->>Ctrl: PATCH /v1/portfolios/PTF-0001 {body}
    Ctrl->>QB: execute(UpdatePortfolioCommand)
    QB->>H: execute(cmd)
    H->>PP: findById(id)
    PP->>PR: findById
    PR->>DB: SELECT
    DB-->>PR: row
    PR-->>H: Portfolio (domain)
    H->>H: apply changes, validate invariants
    alt invariant broken
        H-->>Ctrl: throw DomainException
    else ok
        H->>PP: save(portfolio)
        PP->>PR: save
        PR->>DB: UPDATE
        H-->>Ctrl: updated Portfolio
        Ctrl-->>UI: 200 + PortfolioDto
    end
```

### B6.2 Scheduled SUS8 user sync

```mermaid
sequenceDiagram
    autonumber
    participant Cron as @nestjs/schedule
    participant Svc as UserSyncService
    participant SUS8Port as SUS8DataPort
    participant SUS8A as SUS8DataAdapter
    participant SUS8 as SUS8 API
    participant ImpRepo as ImportBatchRepository
    participant UserRepo as UserRepository
    participant DB as Postgres

    Cron->>Svc: tick (interval)
    Svc->>ImpRepo: create ImportBatch
    ImpRepo->>DB: INSERT import_batch
    Svc->>SUS8Port: fetchUsers(cursor)
    SUS8Port->>SUS8A: fetchUsers
    SUS8A->>SUS8: HTTP GET
    SUS8-->>SUS8A: users[]
    SUS8A-->>Svc: raw rows
    Svc->>DB: UPSERT imp_client (staging)
    Svc->>UserRepo: reconcile(stagedRows)
    UserRepo->>DB: UPSERT users
    Svc->>ImpRepo: mark batch COMPLETED
```

### B6.3 Funding-request approval (polymorphic AccountRequest)

```mermaid
sequenceDiagram
    autonumber
    participant UI as Admin UI
    participant Ctrl as FundingRequestController
    participant CB as CommandBus
    participant H as ApproveFundingRequestHandler
    participant ARP as AccountRequestPort
    participant ARR as AccountRequestRepository
    participant Notif as NotificationPort
    participant DB as Postgres

    UI->>Ctrl: POST /v1/funding-requests/REQ-1/approve
    Ctrl->>CB: execute(ApproveFundingRequestCommand)
    CB->>H: execute(cmd)
    H->>ARP: findById(REQ-1)
    ARP->>ARR: findById
    ARR->>DB: SELECT account_requests<br/>WHERE request_type='FUNDING'
    DB-->>ARR: AccountRequest row
    ARR-->>H: AccountRequest (domain)
    H->>H: assert type == FUNDING<br/>assert status == PENDING
    H->>ARP: approve(req, approverId)
    ARP->>ARR: UPDATE status, approver_id, approved_at
    H->>Notif: notifyClient(...)
    Notif-->>H: ok
    H-->>Ctrl: AccountRequest (approved)
    Ctrl-->>UI: 200 + FundingRequestDto
```

### B6.4 Order placement to FNZ

```mermaid
sequenceDiagram
    autonumber
    participant H as PlaceOrderHandler
    participant Port as FnzOrderPort
    participant Auth as FnzAuthService
    participant Adapter as FnzOrderAdapter
    participant FNZ as FNZ API

    H->>Port: placeOrder(order)
    Port->>Adapter: placeOrder
    Adapter->>Auth: getAccessToken()
    Auth->>FNZ: POST /oauth/token
    FNZ-->>Auth: access_token
    Adapter->>FNZ: POST /orders + Bearer
    alt FNZ 4xx/5xx
        FNZ-->>Adapter: error
        Adapter-->>H: throw DomainException(FNZ_REJECTED)
    else ok
        FNZ-->>Adapter: orderId
        Adapter-->>H: FnzOrderRef
    end
```

(`MockFnzOrderAdapter` is wired in non-prod environments to avoid hitting the real custodian — see `mock-fnz-order.adapter.ts`.)

## B7. Cross-Cutting Concerns

| Concern | Mechanism |
|---|---|
| **Authentication** | JWT signed by upstream IdP; `JwtAuthGuard` verifies per request. `@Public()` opts a route out. |
| **Role gate** | `AdminOnlyGuard` — allows only `TradingRepresentative`, `Staff`, `BackOfficeUser`, `SystemAdministrator`. |
| **Fine-grained authz** | `PermissionGuard` + `@RequirePermission(Permissions.X)` (e.g. `reports:export`). Permission strings live in `shared/constants/permissions.ts`; mappings in `role_permissions` table. |
| **Validation** | Global `ValidationPipe` (whitelist, forbidNonWhitelisted, transform) + DTOs with `class-validator` decorators. |
| **Exceptions** | `DomainException` / `ApplicationException` subclasses. `DomainExceptionFilter` consults `domainExceptionStatusMap` to produce HTTP status + structured body. Register every new error there. |
| **Logging** | Pino via `nestjs-pino`. `pino-http` logs every request with correlation fields. Pretty in dev, JSON in prod. **Never log sensitive payload content** (convention). |
| **i18n** | `nestjs-i18n` for error messages and outgoing notification copy. |
| **Rate limit** | `@nestjs/throttler` on sensitive routes. |
| **Scheduling** | `@nestjs/schedule` — drives SUS8 sync and any other cron. |
| **Health** | `@nestjs/terminus` — liveness / readiness probes via `health.module.ts`. |
| **API docs** | `@nestjs/swagger`. Controllers / DTOs should carry `@ApiTags`, `@ApiOperation`, `@ApiProperty`. |
| **Audit logging** | Operational auditing pattern: handler-level logs of `userId`, filters, and result counts (not payloads). `audit_log` table for durable traces. |
| **Config** | `@nestjs/config` with typed factories under `infrastructure/config/`, unified into `AllConfigType`. Access via `ConfigService<AllConfigType>` with `{ infer: true }`. |

## B8. External Integrations (adapter surface)

| System | Adapter file | Notes |
|---|---|---|
| **Keycloak** | `external/keycloak/keycloak-admin.adapter.ts` | Admin-side identity ops (create/update user, role assignment, password reset). |
| **SUS8** | `external/sus8/sus8-data.adapter.ts` + `core/application/user-sync/services/*` + `run-sync.ts` | Pull sync; staging in `imp_*` tables; reconciliation into `users`. |
| **FNZ** | `external/fnz/{fnz-auth.service, fnz-order.adapter, mock-fnz-order.adapter}.ts` | Custodian orders. Mock swapped in per environment. |
| **Storage** | `external/storage/` | Attachments; file metadata tracked in `file_attachments` + `database-storage` variant for DB-backed blobs. |
| **Notification** | `external/notification/` | Email / in-app messaging. |
| **Onboarding** | `external/onboarding/` | External onboarding-flow integration. |
| **bcrypt** | `external/bcrypt/` | Password hashing port. |
| **JWT** | `external/jwt/` | Token utilities (verification helpers). |
| **id-generator** | `external/id-generator/` | Business-prefixed IDs; backed by `profile_number`. |
| **passport** | `external/passport/` | Strategy wiring (jwt, local, anonymous). |

Every integration has a **port** in `core/application/**/ports` and is wired per feature module. Application code never imports an adapter class directly — only the Symbol token.

## B9. Configuration & Environments

- Environment-variable groups: `app`, `database`, `jwt`, `keycloak`, `sus8`, `fnz`, `storage`, `notification`, …
- Each group has a typed factory (`infrastructure/config/*.config.ts`).
- Factories merge into `AllConfigType`.
- Local dev reads `.env.local`; prod reads injected environment at deploy time.
- `synchronize: true` is **forbidden** — schema changes go through migrations only.

## B10. Local Development

```bash
# Shared Postgres (on robo-network)
docker compose --env-file .env.local -f ../docker-compose.postgres.yaml up -d

# App (watch mode)
bun run start:dev

# Schema
bun run db:generate       # create a migration from entity diffs
bun run db:migrate        # apply pending
bun run db:revert         # roll back last
bun run seed:run          # seed reference + permissions

# One-off operations
bun run sync:sus8         # manual SUS8 pull

# Tests
bun run test              # unit (jest, mocked ports)
bun run test:cov
bun run test:e2e          # spins up docker-compose.e2e.yaml automatically

# Quality
bun run lint
bun run format
```

## B11. Deployment View (sketch)

```mermaid
flowchart LR
    subgraph cluster[Deployment target]
        api1[ms-robo-admin<br/>N instances]
        migr[[migration job<br/>one-shot]]
    end
    pg[(PostgreSQL)]
    kc[Keycloak]
    sus8[SUS8]
    fnz[FNZ]
    lb[Load balancer / ingress]

    lb --> api1
    api1 --> pg
    migr --> pg
    api1 --> kc
    api1 --> sus8
    api1 --> fnz
```

**Assumptions** (current code-base shape):
- Stateless app → horizontally scalable behind any L7 LB.
- Migrations applied as a one-shot job before rolling new instances.
- No internal broker — scheduled jobs run in the same process (caveat for multi-instance: `@nestjs/schedule` will fire in every replica; if a job must be singleton it needs an explicit lock — check before scaling out scheduled work).

---

# Part C — Business Glossary (short)

| Term | Meaning |
|---|---|
| **Robo-advisor** | Platform that recommends and manages portfolios algorithmically based on a client risk profile. |
| **KYC** | Know-Your-Customer — regulatory identity & suitability data collected at onboarding. |
| **Risk profile / Risk level** | `LOW` / `MEDIUM` / `HIGH` classification derived from the questionnaire; caps allowed templates / instruments. |
| **Portfolio** | Investable container with lifecycle `draft` → `active` → `rebalancing` → `closed`, a `riskLevel`, and at most one `isPrimary` per client. |
| **Portfolio template** | Reusable target-allocation blueprint. Portfolios are instantiated from, or rebalanced toward, a template. |
| **Rebalancing** | Bringing actual holdings back to the target allocation by placing buy/sell orders. |
| **Goal** | Financial objective attached to a portfolio: target year, contribution schedule, withdrawal plan. |
| **Funding request** | Client-initiated deposit; requires admin approval. Persisted as `AccountRequest(type=FUNDING)`. |
| **Withdraw request** | Client-initiated withdrawal. Persisted as `AccountRequest(type=WITHDRAW)`. |
| **Instrument** | Tradable asset (fund, ETF, bond…) referenced by allocations, holdings, and movements. |
| **Holding** | Current position of an instrument in an account. |
| **Movement** | A trade / transfer / corporate-action entry on an account. |
| **Agent / TR** | Trading Representative; services a set of accounts; can have a parent TR (hierarchy). |
| **Company / Branch** | Organizational structure above agents. |
| **FNZ** | External custodian / OMS where trades actually execute. |
| **SUS8** | External system of record for user master data. |
| **Keycloak** | IdP for SSO and admin user management. |
| **Back Office** | Operational staff reviewing requests, onboarding, and trades. |

---

# Part D — References

- `CLAUDE.md` — working conventions for contributors (repo root).
- `tasks/phase*/` — per-feature master plans.
- `src/main.ts` — bootstrap.
- `src/shared/constants/injection-tokens.ts` — Symbol registry.
- `src/presentation/http/shared/filters/domain-exception.filter.ts` — exception → HTTP status map.
- `src/infrastructure/persistence/entities/` — TypeORM entities grouped by domain.
- `src/infrastructure/persistence/migrations/` — schema history.

---

*Living document. When a domain is split, renamed, or a new integration is added, update the matching section rather than letting the doc drift.*

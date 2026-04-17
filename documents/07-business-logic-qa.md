# Business Logic Deep-Dive & Q&A Preparation

> This document extracts and synthesizes all business logic, workflows, and decision rules from the handover documentation and functional specification to prepare you for Q&A sessions and new feature planning.

---

## 1. Core Business Domains & Workflows

### 1.1 Risk Profiling Workflow

```
Client/TR → Submit Questionnaire → Score Calculated → Risk Profile Mapped → Portfolio Strategy Assigned
```

**Key Logic:**
- Questionnaire consists of multiple questions with weighted answers
- Each answer has a numeric score
- Total score maps to a risk profile level
- Risk profile determines eligible portfolio strategies/templates
- `QuestionCondition` entities support conditional question display logic
- TR can submit risk profile requests on behalf of clients

**Entities Involved:**
- `question`, `question-answer`, `question-submission`, `question-condition`
- Scoring logic in questionnaire domain

**API Flow:**
| Actor | Endpoint | Action |
|---|---|---|
| Client (Web) | `GET /v1/questions` | Fetch questionnaire |
| Client (Web) | `POST /v1/submissions` | Submit answers |
| Admin | `GET /v1/questionnaires` | View all submissions |
| TR | `POST /v1/tr/risk-profile-requests` | Submit on behalf of client |

---

### 1.2 Portfolio Management Workflow

```
Risk Profile → Template Selection → Portfolio Created → Strategy Updates → Rebalancing
```

**Key Logic:**
- **Portfolio Templates** define model portfolios (asset allocation percentages)
- Templates are mapped to risk levels (Conservative, Balanced, Aggressive, etc.)
- When a client selects a strategy, a `Portfolio` is created linked to their `User` (via `portfolio.user_id`). A user may hold multiple portfolios simultaneously; exactly one is flagged `is_primary = true` and only the primary portfolio is mutable via the portfolio-request workflow. *(The UTrade Robo handover spec modelled this as `Account ──< Portfolio`; the current schema dropped that link — see migration `1773047833410-AddUserIdStatusIsPrimaryToPortfolio`. Holdings still live on `Account`, so any report that needs "portfolio valuation" must traverse `portfolio.user_id → clients.user_id → client_accounts → accounts → account_holdings`.)*
- Portfolio has `PortfolioDetail` entries (individual fund allocations / target weightages)
- Portfolio links to `Goal` (investment objective)
- Portfolio can reference a `QuestionSubmission` (nullable FK)

**Status Lifecycle** (from `PortfolioStatus` enum in `entities/enums/portfolio.enum.ts`):
```
DRAFT → ACTIVE → REBALANCING → ACTIVE
                              ↘ CLOSED
```
Approval/rejection states (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`) live on the `portfolio-request` entity, not on `Portfolio` itself.

**API Flow:**
| Actor | Endpoint | Action |
|---|---|---|
| Client | `PUT /v1/portfolios/:id/strategy` | Update strategy |
| Admin | `GET /v1/portfolios` | List all portfolios |
| Admin | `PATCH /v1/portfolios/:id/approve` | Approve portfolio |

---

### 1.3 Portfolio Request Workflow

```
Client → Submit Request → Admin Review → Approve/Reject → Client Confirm → Execute
```

**This is the central approval workflow** for strategy changes:

1. **Client submits** a portfolio request (strategy change, rebalancing)
2. **Admin/BackOffice reviews** the request
3. **Admin approves or rejects** the request
4. **Client confirms** the approved request (double confirmation)
5. **System executes** the strategy change

**Key Distinction: Admin vs Client endpoints**
- Admin: `PUT /v1/portfolio-requests/:id/approve` or `/reject`
- Client: `PUT /v1/portfolio-requests/:id/confirm`

**Entities:** `account-request` (polymorphic — used for funding, withdraw, and portfolio requests)

---

### 1.4 Funding Request Workflow

```
Client → Submit Deposit Amount → Admin Review → Approve → Funds Deposited
```

**Key Logic:**
- Client specifies deposit amount and attaches proof (via `FileAttachment`)
- Admin reviews and approves/rejects
- Multi-currency support via `Currency` and `CurrencyRate` entities
- `pending-approvals` endpoint for admin dashboard widget

**API Flow:**
| Actor | Endpoint |
|---|---|
| Client | `POST /v1/funding-requests` |
| Client | `GET /v1/funding-requests` |
| Admin | `GET /v1/funding-requests` |
| Admin | `PUT /v1/funding-requests/:id/approve` |
| Admin | `GET /v1/funding-requests/pending-approvals` |

---

### 1.5 Withdrawal Request Workflow

```
Client → Submit Withdrawal → Balance Validation → Admin Review → Approve → Funds Withdrawn
```

**Key Logic:**
- Client specifies withdrawal amount
- **Balance validation** occurs (cannot withdraw more than available balance)
- Admin reviews and approves/rejects
- Proof documents may be attached
- Withdrawal tracking with status updates

> [!IMPORTANT]
> Balance validation is a critical business rule — the system must check `AccountBalance` before allowing withdrawal requests.

---

### 1.6 Trading & Order Execution

```
Portfolio Rebalancing → Order Generation → FNZ/Tapico Execution → Status Polling → Settlement
```

**Key Logic:**
- Orders are generated based on portfolio strategy differences
- Execution happens via **FNZ/Tapico API** (external trading platform)
- **Mock mode** available (`FNZ_USE_MOCK=true`) for development
- **Status polling** via CRON job (`FNZ_ORDER_STATUS_POLL_CRON`)
- Holdings tracking via `AccountHolding`, `AccountMovement`, `AccountBalance`
- Valuation snapshots for performance tracking

**Multi-currency:**
- `Currency` entity defines supported currencies
- `CurrencyRate` tracks exchange rates
- `AccountBalance` tracks per-currency balances

---

### 1.7 User Sync (SUS8 Redshift)

```
SUS8 Datalake → Scheduled Sync → Import Staging Tables → Validation → User Creation/Update
```

**Key Logic:**
- Automated sync from **AWS Redshift Serverless** (SUS8 datalake)
- CRON schedule: `0 0 2 * * *` (2 AM daily), disabled by default
- Data lands in 11 **import staging tables** (`imp-*` entities)
- Import tracked via `ImportBatch` and `ImportBatchDetail`
- Manual trigger: `bun run sync:sus8`
- **Admin-only** feature (not available in ms-robo-web)

**Import Staging Entities:**
1. `imp-account` → Client accounts
2. `imp-client` → Client profiles
3. `imp-agent` → Trading agents
4. `imp-acc-holding` → Account holdings
5. `imp-acc-movement` → Account movements
6. `imp-acc-balance` → Account balances
7. `imp-instrument` → Financial instruments
8. `imp-exch-rate` → Exchange rates
9. `imp-acc-settlement` → Account settlements
10. `import-batch` → Batch tracking
11. `import-batch-detail` → Batch item details

---

### 1.8 SSO Authentication (Keycloak PKCE)

**Client Portal SSO Flow:**
```
1. Frontend: generateCodeVerifier() → 64-char random string → sessionStorage
2. Frontend: generateCodeChallenge() → SHA-256 base64url hash
3. Redirect to Keycloak /authorize with code_challenge + state
4. User authenticates at Keycloak
5. Keycloak redirects to /auth/callback?code=X&state=Y
6. Frontend: ssoCallback(code, codeVerifier, redirectUri) → backend
7. Backend: exchanges code with Keycloak → returns JWT tokens
8. Frontend: stores tokens in portal-auth-storage → redirect to dashboard
```

**Logout:**
- Uses `idTokenHint` for Keycloak session termination
- Backend endpoint: `POST /v1/auth/sso/logout`

---

### 1.9 TR (Trading Representative) Impersonation

**Flow:**
```
TR Logs In → ClientGate Blocks → TR Selects Client → All API Calls Use Client's userId
```

**Key Logic:**
- `ClientGate.tsx` component wraps all routes when user has TR role
- TR must select a client via `ClientSelector.tsx` before proceeding
- Selected client stored in `useClientStore` (Zustand)
- All API requests inject `userId` parameter of selected client
- TRs can:
  - Submit risk profile requests on behalf of clients
  - Initiate strategy change requests
  - View client accounts and portfolios

---

## 2. Organization & Account Hierarchy

```
Company
└── Branch
    └── Agent
        └── TrCode
            ├── TrCodeAccount ──► Account
            └── TrCodeClient ──► Client
```

**Permission Scoping:** `global > company > branch > own`
- **Global**: Can see/manage all resources
- **Company**: Restricted to own company's resources
- **Branch**: Restricted to own branch's resources
- **Own**: Can only manage own resources

---

## 3. Critical Business Rules

| # | Rule | Domain | Impact |
|---|---|---|---|
| 1 | Withdrawal amount ≤ available balance | Withdraw Request | Prevents overdraft |
| 2 | Risk profile determines eligible strategies | Questionnaire/Portfolio | Investment suitability |
| 3 | Portfolio requests need double confirmation | Portfolio Request | Admin approve + Client confirm |
| 4 | Schema changes only in ms-robo-admin | Database | Architecture integrity |
| 5 | JWT secrets must match across backends | Authentication | Token validation |
| 6 | CompanyId auto-injected on admin writes | Admin API | Data isolation |
| 7 | TR must select client before any action | TR Flow | Audit trail |
| 8 | FNZ mock mode for development | Trading | No real trades in dev |
| 9 | Token auto-refresh on 401 | Auth | UX continuity |
| 10 | No Co-Authored-By lines in commits | Git | Commitlint enforcement |

---

## 4. Q&A Preparation

### Architecture Questions

**Q: Why are there two separate backends (ms-robo-admin vs ms-robo-web)?**
> A: Security isolation. Admin operations (CRUD, approvals, user management) are separated from client-facing operations. Different RBAC rules, different Keycloak clients, different API surfaces. Prevents client endpoints from accidentally exposing admin functionalities.

**Q: Why does ms-robo-admin own the schema and ms-robo-web consumes it?**
> A: Single source of truth for database schema. Prevents migration conflicts. Entity changes are made once in ms-robo-admin, then synced via `bun run db:sync`. Both services share the same PostgreSQL database.

**Q: Why CQRS pattern?**
> A: Clean separation of read/write operations. Commands handle state changes (mutations), Queries handle data retrieval. Enables independent scaling and more testable code. Each operation is a standalone class.

**Q: How does dependency injection work?**
> A: Uses Symbol tokens (not string tokens). Example: `{ provide: USER_REPOSITORY, useExisting: UserRepositoryAdapter }`. This enforces compile-time type safety and follows the ports & adapters pattern.

### Business Logic Questions

**Q: How does the risk profiling work?**
> A: Questionnaire → weighted score calculation → score maps to risk profile level → risk level maps to eligible portfolio templates. Conditional logic in questions (`QuestionCondition` entities).

**Q: What approval workflows exist?**
> A: Three types via `AccountRequest` entity: (1) Portfolio change requests, (2) Funding deposit requests, (3) Withdrawal requests. All follow Submit → Review → Approve/Reject flow. Portfolio requests have an additional Client Confirm step.

**Q: How does TR impersonation work?**
> A: TR logs in → ClientGate component forces client selection → selected userId stored in Zustand → all API calls inject userId parameter. Backend validates TR has permission to access that client.

**Q: How is trading executed?**
> A: Via FNZ/Tapico API integration. Mock mode available for development. Orders are created, submitted to FNZ, then status polled via CRON job. Holdings updated upon settlement.

### Technical Questions

**Q: How to add a new database entity?**
> A: (1) Create entity in ms-robo-admin/entities, (2) Run `bun run db:generate` to create migration, (3) Run `bun run db:migrate`, (4) Run `bun run db:sync` to copy to ms-robo-web.

**Q: How to add a new API endpoint?**
> A: (1) Create Command/Query class, (2) Create Handler, (3) Register in module, (4) Create Controller endpoint, (5) Create DTOs. Follow existing patterns in the context directories.

**Q: How is auth state managed on frontend?**
> A: Zustand stores persisted to localStorage. Admin uses `admin-` prefix, Client uses `portal-` prefix. Auto token refresh on 401 with request queuing (all pending requests are replayed after refresh).

**Q: How do environment configs work across environments?**
> A: Backend env vars embedded in K8s ConfigMaps. Frontend env vars baked at build time via `VITE_` prefix (separate builds per environment).

---

## 5. Feature Planning Checklist

When implementing a new feature, follow this checklist:

### Backend Changes (ms-robo-admin)
- [ ] Define domain entities (if new data)
- [ ] Create domain value objects and errors
- [ ] Define ports (repository interfaces)
- [ ] Create Command/Query classes
- [ ] Create Handlers
- [ ] Create repository adapters
- [ ] Create TypeORM entities
- [ ] Generate and run migration
- [ ] Create mappers (domain ↔ persistence)
- [ ] Create DTOs (request/response)
- [ ] Create Controllers
- [ ] Register in feature module
- [ ] Add seed data (if needed)
- [ ] Sync entities to ms-robo-web: `bun run db:sync`
- [ ] Write unit tests
- [ ] Update Swagger documentation

### Backend Changes (ms-robo-web, if client-facing)
- [ ] Create/sync entities (from ms-robo-admin sync)
- [ ] Create repository adapters
- [ ] Create Commands/Queries/Handlers
- [ ] Create DTOs and Controllers
- [ ] Register in feature module
- [ ] Write unit tests

### Frontend Changes (mfe-robo-admin and/or mfe-robo-web)
- [ ] Define TypeScript types
- [ ] Create API service functions
- [ ] Create React Query hooks
- [ ] Create page components
- [ ] Create feature-specific components
- [ ] Add routes to App.tsx
- [ ] Add to sidebar navigation (if needed)
- [ ] Add permission guards
- [ ] Write component tests

### Infrastructure
- [ ] Update docker-compose if new services
- [ ] Update Kubernetes manifests
- [ ] Update environment variables
- [ ] Update E2E tests (RBAC matrix)

---

## 6. Known Technical Considerations

| Item | Details |
|---|---|
| **HeroUI beta** | Using 3.0.0-beta.8 — may have breaking changes |
| **ms-robo-dataloader empty** | Placeholder repo, data loading via ms-robo-admin |
| **FNZ mock mode** | Default `true` — real trading requires credentials |
| **SUS8 sync disabled** | Default `false` — requires Redshift access |
| **Single replica** | K8s deployment: 1 replica per service |
| **DB connection pool** | Max 100 connections per backend |
| **File storage** | Database storage (not S3) — 5MB max |
| **Token refresh** | Request queuing on 401 — potential race condition area |
| **Keycloak realm import** | Auto-imported from JSON on first startup |

---

## 7. Domain Glossary

| Term | Definition |
|---|---|
| **TR** | Trading Representative — manages client accounts |
| **FA** | Financial Advisor |
| **FM** | Fund Manager — manages model portfolios |
| **PM** | Portfolio Manager (same as Back Office) |
| **FNZ/Tapico** | External trading platform for order execution |
| **SUS8** | UOB Kay Hian's data warehouse (Redshift) |
| **PKCE** | Proof Key for Code Exchange (OAuth extension for public clients) |
| **CQRS** | Command Query Responsibility Segregation |
| **ROSA** | Red Hat OpenShift on AWS |
| **UBI8** | Red Hat Universal Base Image 8 |
| **Model Portfolio** | Template portfolio with predefined asset allocations |
| **Risk Profile** | Client's investment risk tolerance category |
| **Account Group** | Grouping of related accounts |
| **Valuation Snapshot** | Point-in-time portfolio value recording |

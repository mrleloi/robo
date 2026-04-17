# Datalake Sync Feature — Full Specification

> **Feature**: SUS8 Redshift Datalake Synchronization
> **Module**: `ms-robo-admin` → `user-sync` domain context
> **Datalake**: AWS Redshift Serverless, schema `utrade_robo`
> **Date**: 2026-04-07

---

## 1. Feature Purpose

Synchronize master data from UOB Kay Hian's corporate datalake (SUS8 Redshift) into the Robo Advisory platform, keeping the local PostgreSQL database aligned with the source-of-truth systems (trading platform, CRM, etc.)

### 1.1 Data Domains

| # | Domain | Redshift View | Target in PostgreSQL | Sync Direction |
|---|---|---|---|---|
| 1 | **Client Accounts** | `vw_robo_acct` (1,282 rows) | `user`, `client`, `account`, `contact` | Redshift → Robo (one-way) |
| 2 | **Holdings/Allocation** | `vw_subs8_pw_shldg` (2 rows) | `account_holding`, `instrument` | Redshift → Robo (one-way) |
| 3 | **Trading Reps (TRs)** | `vw_subs8_pw_tr` (~100 rows) | `agent`, `tr_code` | Redshift → Robo (one-way) |
| 4 | **Trust Accounts** | `vw_subs8_pw_trust` (0 rows) | TBD | Redshift → Robo (one-way) |
| 5 | **Activity/Transactions** | `vw_subs8_pw_acty09` (no permission) | `account_movement` | Redshift → Robo (one-way) |

### 1.2 Business Value
- Admin users see real client accounts, holdings, and TR assignments from the trading platform
- Client users can log in and see their actual portfolio holdings from the brokerage system
- Data kept in sync automatically (daily CRON) or on-demand (admin UI)

---

## 2. Current Implementation Status

### 2.1 What EXISTS (✅ Built)

| Component | File | Status |
|---|---|---|
| Redshift connection adapter | `src/infrastructure/external/sus8/sus8-data.adapter.ts` | ✅ Complete — connects via `pg` Pool, queries `vw_robo_acct` |
| User Sync service | `src/core/application/user-sync/services/user-sync.service.ts` | ✅ Complete — CRON + manual sync |
| SUS8 port interface | `src/core/application/user-sync/ports/sus8-data.port.ts` | ✅ `Sus8Account` type, `fetchNewUsersSince()`, `fetchAccountChunk()` |
| Keycloak admin port | `src/core/application/user-sync/ports/keycloak-admin.port.ts` | ✅ `createUser()`, `findUserByEmail()` |
| Onboarding API port | `src/core/application/user-sync/ports/onboarding-api.port.ts` | ✅ `registerUser()` — calls iZeno service |
| NestJS module | `src/presentation/modules/user-sync.module.ts` | ✅ DI wiring complete |
| CLI runner | `src/core/application/user-sync/run-sync.ts` | ✅ `bun run sync:sus8 [--limit N]` |
| Config module | `src/infrastructure/config/sus8/sus8.config.ts` | ✅ All env vars mapped |
| 11 Import staging entities | `src/infrastructure/persistence/entities/import/` | ✅ DB tables exist via migration |
| Admin Import UI (frontend) | `mfe-robo-admin/src/features/import/` | ✅ Dashboard, New Import, Detail pages |

### 2.2 What is MISSING (❌ Not Built)

| Component | Gap |
|---|---|
| **Backend Import API** (`/v1/import`) | ❌ No controller exists — frontend calls it but backend has no endpoint |
| **Holdings sync** from `vw_subs8_pw_shldg` | ❌ No code queries this view |
| **TR sync** from `vw_subs8_pw_tr` | ❌ No code queries this view |
| **Staging table pipeline** | ❌ No code writes to `imp_*` staging tables |
| **Staging → Production promotion** | ❌ No code moves data from staging to production tables |
| **`ms-robo-dataloader`** | ❌ Empty repository (placeholder only) |
| **Sync enabled on UAT** | ❌ `SUS8_SYNC_ENABLED=false` — never ran |

### 2.3 What is PARTIALLY BUILT (⚠️)

| Component | Details |
|---|---|
| **User sync → User creation** | Maps ~33 of 42 fields from `vw_robo_acct` into the `Sus8Account` DTO, but only writes `firstName` to DB on update. No client/account/contact population |
| **Admin Import UI** | Frontend pages exist but backend `/v1/import` endpoint doesn't exist |

---

## 3. Detailed Sync Behavior

### 3.1 Current User Sync Flow

```
┌─── CRON: 2AM daily (or manual via CLI) ──────────────────────────────┐
│                                                                       │
│  1. fetchAccountChunk(limit=1000, offset=0) from vw_robo_acct        │
│  2. Deduplicate by email (lowercase, trimmed)                         │
│  3. For each account:                                                 │
│     ├── Skip if no email                                              │
│     ├── If user exists (by accountNo OR email):                       │
│     │   └── Update firstName only → 'updated'                        │
│     └── If new user:                                                  │
│         ├── Create User in PostgreSQL (keycloakSubjectId = null)      │
│         ├── Call Onboarding API (iZeno) → registerUser()              │
│         │   ├── action='insert' → success, keep user                  │
│         │   ├── action='merge'  → success, keep user                  │
│         │   ├── action='exists' → success, keep user                  │
│         │   └── action='reject' → ROLLBACK: delete user from DB       │
│         └── On any error → ROLLBACK: delete user from DB              │
│  4. Save SUS8_LAST_SYNC_TIME in system parameters                     │
│  5. Log: Fetched: X, Created: Y, Updated: Z, Skipped: W, Errors: E  │
│                                                                       │
└───────────────────────────────────────────────────────────────────────┘
```

### 3.2 Create vs Update (Override) Behavior

| Scenario | Lookup | Action | Fields Updated | Override? |
|---|---|---|---|---|
| New user (no match by accountNo or email) | N/A | **CREATE** | username, email, referenceId, firstName, roleId, companyId | N/A |
| Existing user (match by accountNo) | `findByUsername(accountNo)` | **UPDATE** | firstName only | ⚠️ Partial — only firstName |
| Existing user (match by email) | `findByEmail(email)` | **UPDATE** | firstName only | ⚠️ Partial — only firstName |
| No email in Redshift row | N/A | **SKIP** | None | N/A |
| Duplicate email in same batch | Dedup set | **SKIP** (2nd occurrence) | None | N/A |
| Onboarding API rejects | N/A | **ROLLBACK** | User deleted from DB | N/A |

### 3.3 Entity State After Sync

| Entity | Created? | State |
|---|---|---|
| `User` | ✅ Yes | Active by default. No `status` field — exists = active |
| `Client` | ❌ No | Not created by sync |
| `Account` | ❌ No | Not created by sync |
| `Contact` | ❌ No | Not created by sync |
| `AccountHolding` | ❌ No | Not synced from datalake |
| `Agent/TrCode` | ❌ No | Not synced from datalake |
| Keycloak user | ❌ Not directly | Onboarding API handles Keycloak provisioning separately |

---

## 4. Redshift View Schemas (from exported data)

### 4.1 `vw_robo_acct` — 42 columns

```sql
-- Columns (from CSV header):
dealercd, acctno, paracgrpcd, acctgrpcd, descriptn, acctfname, subacctnm,
acctstat, acctctgcd, autname1, olocation, oofficernm, remark1,
custkey, custfname, idissccd, idnumber,
custkeyj1, custfnam01, idissccd01, idnumber01,
custkeyj2, custfnam02, idissccd02, idnumber02,
phonecty, phone, phone1cty, phone1, inetmail,
dtacctopen, dtacclosed, dtbirth,
corraddr1, corraddr2, corraddr3, corraddr4, corraddr5, corrstate, corrpostcd, corrcouty,
prtstmt
```

**Key values observed:**
- `acctgrpcd` = always `IROBO`
- `acctstat`: `A` (Active), `C` (Closed)
- `acctctgcd` = `1`
- `dealercd`: mostly `436`, some `819`
- `descriptn` = `ROBO ACCOUNT (UTRADE UOBKH)`
- `dtbirth` = `1900-01-01` (placeholder, not real DOB)

### 4.2 `vw_subs8_pw_shldg` — 14 columns (Holdings/Allocation)

```sql
acctno, mrktcd, prodcd, instrument_name, instrument_class_code,
instrument_type, totcdsqt, shrpoolid, acctgrpcd, ctrparty,
currency_code, closeprice, isin, ticker_code, date
```

**Sample data (2 rows, both account 0498002):**
| acctno | mrktcd | prodcd | instrument_name | type | qty | currency | price | isin | date |
|---|---|---|---|---|---|---|---|---|---|
| 0498002 | ASX | N150 | NAT'L AUSTRALIA BANK, NAB | EQUITY | 2,881 | AUD | 41.80 | AU000000NAB4 | 2026-03-11 |
| 0498002 | ASX | W194 | WESTPAC BANKING CORPN, WBC | EQUITY | 2,806 | AUD | 39.85 | AU000000WBC1 | 2026-03-11 |

### 4.3 `vw_subs8_pw_tr` — 4 columns (Trading Reps)

```sql
dealercd, inetmail, idissccd, idnumber
```

### 4.4 `vw_subs8_pw_trust` — 4 columns (empty)

```sql
acctno, ?column?, ccyabbr, trufcy
```

### 4.5 `vw_subs8_pw_acty09` — No permission

---

## 5. Import Staging Table Design (Already in Schema)

The system already has 11 import staging tables designed for a **2-phase sync architecture**:

### Phase 1: Raw Import → Staging Tables
| Staging Table | Type Options |
|---|---|
| `imp_clients` | client |
| `imp_accounts` | account |
| `imp_agents` | agent |
| `imp_acc_holdings` | holdings |
| `imp_acc_movements` | movement |
| `imp_acc_balances` | balance |
| `imp_instruments` | instrument |
| `imp_exch_rates` | exchange-rate |
| `imp_acc_settlements` | settlement |

### Phase 2: Staging → Production Tables
| Staging | Production Target |
|---|---|
| `imp_clients` → | `client`, `contact`, `user` |
| `imp_accounts` → | `account`, `client_account` |
| `imp_agents` → | `agent`, `tr_code` |
| `imp_acc_holdings` → | `account_holding` |
| `imp_acc_movements` → | `account_movement` |
| `imp_acc_balances` → | `account_balance` |
| `imp_instruments` → | `instrument` |
| `imp_exch_rates` → | `currency_rate` |
| `imp_acc_settlements` → | (settlement tracking) |

### Batch Tracking
```
ImportBatch (header)
├── importType: CLIENT | ACCOUNT | HOLDINGS | ...
├── fileName: source identifier
├── status: PENDING → PROCESSING → COMPLETED | FAILED
├── totalRecords / processedRecords / errorRecords
├── startedAt / completedAt
└── errorMessage

ImportBatchDetail (per row)
├── rowNumber
├── status: PENDING → SUCCESS | ERROR
├── rawData (JSON)
├── errorMessage
└── ManyToOne → ImportBatch
```

### Frontend Import UI (Already Built)

Admin UI at `/import` supports:
- **Dashboard**: List all import batches with type/status filter
- **New Import**: Select type (8 types) + upload CSV → Execute
- **Detail**: View batch info + per-row results (success/error)
- **Permission**: `import:read`, `import:execute`

**BUT: Backend `/v1/import` API endpoint does NOT exist** — the frontend is wired but backend is missing.

---

## 6. Admin Frontend Impact

| Page | Route | Current Data Source | After Sync |
|---|---|---|---|
| Client Management | `/clients` | Manual admin creation | Clients from datalake auto-created |
| User Management | `/user-management` | Manual or current sync (User only) | Users with full profile data |
| Holdings | `/holdings` | FNZ/Tapico trading API | Could also show datalake holdings |
| Import | `/import` | No backend → broken | Functional import dashboard |
| Dashboard | `/dashboard` | Counts from DB | Higher counts after sync populates data |

---

## 7. Client Portal Impact

| Page | Route | Before Sync | After Sync |
|---|---|---|---|
| Login | `/login` | Only manually created users | Datalake users can log in |
| Dashboard | `/` | Empty for new users | Show holdings from datalake |
| Holdings | (dashboard widget) | From FNZ only | From FNZ + datalake snapshots |

---

## 8. Identified Risks & Design Decisions

### 8.1 Override / Conflict Resolution

| Question | Current Behavior | Needs Decision |
|---|---|---|
| User already exists with different data? | Only updates `firstName` | Should we update email, phone, address too? |
| Account closed in datalake (`acctstat=C`)? | Still creates/keeps user | Should we deactivate/soft-delete? |
| Duplicate accounts (same `acctno`, multiple rows)? | First match wins | How to handle? (data shows duplicates, e.g., acctno 0498109 appears twice) |
| Holdings data date-specific? | Not handled | Always overwrite with latest? Keep history? |
| TR already exists as system user? | Not handled | Link TR to existing user? Create agent record? |

### 8.2 Data Quality Issues Observed

| Issue | Detail |
|---|---|
| `dtbirth = 1900-01-01` | Placeholder, not real DOB — should not be stored |
| Duplicate `acctno` rows | Same account appears multiple times with slightly different data |
| Data masking | CSV shows masked data (`S91******`) — is this masking at Redshift level or export? |
| Minimal holdings data | Only 2 rows in shldg, 1 account — is this expected or data not yet loaded? |
| No permission on `acty09` | Need client to grant access to `sit_svc_robo` |

---

## 9. What Needs Clarification (see Q&A doc)

→ See companion file: `qa-datalake-sync.md`

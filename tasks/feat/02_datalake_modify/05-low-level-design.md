# Datalake Sync — Low-level Design Document

> **Feature**: SUS8 Redshift → PostgreSQL Data Synchronization
> **Version**: v2.0 (rebuilt from real datalake analysis)
> **Date**: 2026-04-07

---

## Table of Contents

1. [Sync Direction & Data Flow](#1-sync-direction--data-flow)
2. [Sync Pipelines](#2-sync-pipelines)
3. [Field Mapping Tables](#3-field-mapping-tables)
4. [Conflict Resolution](#4-conflict-resolution)
5. [Entity Relationship Graph](#5-entity-relationship-graph)
6. [Error Handling & Recovery](#6-error-handling--recovery)
7. [Trigger Mechanisms](#7-trigger-mechanisms)
8. [Batch Tracking & History](#8-batch-tracking--history)
9. [Data Validation Rules](#9-data-validation-rules)
10. [Extensibility Design](#10-extensibility-design)
11. [Open Questions](#11-open-questions)

---

## 1. Sync Direction & Data Flow

### 1.1 Direction: **One-Way (Redshift → PostgreSQL)**

```
┌─────────────────┐         ┌───────────────────┐        ┌────────────────────┐
│   SUS8 Redshift  │  ────►  │  Import Staging    │  ────► │   Production       │
│   (Source of     │  READ   │  (imp_* tables)    │ PROMOTE│   (users, clients, │
│    Truth)        │  ONLY   │  Validation layer  │        │    accounts, etc.) │
└─────────────────┘         └───────────────────┘        └────────────────────┘
     ▲                                                           │
     │                         NEVER writes back                 │
     └───────────────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> **One-way sync only.** The Robo platform is a **consumer** of datalake data. It NEVER writes back to Redshift.
> This eliminates two-way conflict scenarios entirely.

### 1.2 Conflict Sources (Even in One-Way)

Even with one-way sync, conflicts can arise:

| Conflict Type | Example | When |
|---|---|---|
| **Key collision** | User with email X already exists, datalake sends new user with same email | Create flow |
| **Stale override** | Admin manually updated user phone, sync overwrites with older datalake value | Update flow |
| **Orphan reference** | Holdings references acctno that doesn't exist locally | Holdings sync |
| **Enum mismatch** | Datalake has `mrktcd=ASX`, DB enum `Market` doesn't have `asx` | Holdings sync |
| **Type mismatch** | Datalake sends `dtbirth='1900-01-01'` placeholder | All flows |
| **Duplicate source** | Datalake returns same `acctno` in multiple rows | Account sync |
| **Cascade conflict** | Creating Account requires AccountGroup that doesn't exist | Account sync |

### 1.3 Three-Phase Architecture

```
Phase 1: EXTRACT         Phase 2: VALIDATE + STAGE       Phase 3: PROMOTE
─────────────────        ──────────────────────────       ──────────────────
Redshift View      ───►  imp_* staging table        ───►  Production table
(raw datalake data)      (per-row validation,              (final entities,
                          type checking,                    relationship
                          dedup, format fix)                wiring, status
                                                           management)
```

---

## 2. Sync Pipelines

### Overview: 4 Independent Pipelines

| # | Pipeline | Source View | Staging Table | Production Tables | Dependencies |
|---|---|---|---|---|---|
| P1 | **TR Sync** | `vw_subs8_pw_tr` | `imp_agents` | `agent`, `tr_code`, `contact` | None (leaf) |
| P2 | **Account Sync** | `vw_robo_acct` | `imp_clients` + `imp_accounts` | `user`, `client`, `contact`, `account`, `client_account` | P1 (TRs) |
| P3 | **Holdings Sync** | `vw_subs8_pw_shldg` | `imp_acc_holdings` | `instrument`, `account_holding` | P2 (Accounts) |
| P4 | **Activity Sync** | `vw_subs8_pw_acty09` | `imp_acc_movements` | `account_movement` | P2, P3 |

### Execution Order (respects dependency chain)

```
P1 (TR) ──► P2 (Account) ──► P3 (Holdings) ──► P4 (Activity)
   │              │                │
   │              │                └── cần Account + Instrument tồn tại
   │              └── cần Agent/TrCode tồn tại (nếu auto-assign TR)
   └── không phụ thuộc gì
```

> [!WARNING]
> **Trong mỗi pipeline, thứ tự entity creation cũng quan trọng:**
> - P2 phải tạo `Contact` → `Client` → `Account` → `ClientAccount` theo thứ tự
> - P3 phải tạo `Instrument` trước `AccountHolding`

---

## 3. Field Mapping Tables

### 3.1 Pipeline P2: Account Sync (`vw_robo_acct` → Production)

#### 3.1.1 → `Contact` entity

| # | Redshift Column | Type | → DB Column | Type | Transform | If Null | If Conflict |
|---|---|---|---|---|---|---|---|
| 1 | `custfname` | varchar | `name` | varchar(255) | Direct | ❌ SKIP (required) | Overwrite |
| 2 | `phonecty` | varchar | `tel1Country` | varchar(5) | Direct | Store null | Overwrite |
| 3 | `phone` | varchar | `tel1` | varchar(25) | Direct | Store null | Overwrite |
| 4 | `phone1cty` | varchar | `tel2Country` | varchar(5) | Direct | Store null | Overwrite |
| 5 | `phone1` | varchar | `tel2` | varchar(25) | Direct | Store null | Overwrite |
| 6 | `inetmail` | varchar | `email` | varchar(100) | lowercase + trim | ❌ SKIP (required) | **❓ Decision needed** |
| 7 | `corraddr1` | varchar | `addr1` | varchar(200) | Direct | Store null | Overwrite |
| 8 | `corraddr2` | varchar | `addr2` | varchar(40) | Direct | Store null | Overwrite |
| 9 | `corraddr3` | varchar | `addr3` | varchar(40) | Direct | Store null | Overwrite |
| 10 | `corraddr4` | varchar | `addr4` | varchar(40) | Direct | Store null | Overwrite |
| 11 | `corraddr5` | varchar | `addr5` | varchar(40) | Direct | Store null | Overwrite |
| 12 | `corrpostcd` | varchar | `postcode` | varchar(10) | Direct | Store null | Overwrite |
| 13 | `corrstate` | varchar | `state` | varchar(40) | Direct | Store null | Overwrite |
| 14 | `corrcouty` | varchar(2) | `country` | varchar(5) | Direct | Store null | Overwrite |

**Lookup key**: `email` (unique per Contact, shared with User)
**ID generation**: `CON-{sequence}` (new) or existing Contact ID (update)

#### 3.1.2 → `Client` entity

| # | Redshift Column | Type | → DB Column | Type | Transform | If Null | If Conflict |
|---|---|---|---|---|---|---|---|
| 1 | `custfname` | varchar | `name` | varchar(255) | Direct | ❌ SKIP | Overwrite |
| 2 | `custfname` | varchar | `shortName` | varchar(70) | Truncate to 70 | Store null | Overwrite |
| 3 | `idnumber` | varchar | `nric` | varchar(30) | Direct | Store null | **❓ Key conflict** |
| 4 | `idissccd` | varchar(2) | `country` | varchar(5) | Direct | Store null | Overwrite |
| 5 | `dtbirth` | date | `dateOfBirth` | date | Parse, null if `1900-01-01` | Store null | Overwrite |
| 6 | — | — | `userId` | FK → User | Set after User creation | — | — |
| 7 | — | — | `contactId` | FK → Contact | Set after Contact creation | — | — |
| 8 | — | — | `status` | enum | `acctstat=A` → ACTIVE, `C` → CLOSED | ACTIVE | **❓ Decision** |

**Lookup key**: `nric` (or `custkey` as secondary)
**ID generation**: `CLN-{sequence}`

#### 3.1.3 → `User` entity

| # | Redshift Column | Type | → DB Column | Type | Transform | If Null | If Conflict |
|---|---|---|---|---|---|---|---|
| 1 | `acctno` | varchar | `username` | varchar (unique) | Direct | ❌ SKIP | **Keep existing** |
| 2 | `acctno` | varchar | `referenceId` | varchar(50) | Direct | — | Keep existing |
| 3 | `inetmail` | varchar | `email` | varchar(255) | lowercase + trim | ❌ SKIP | **❓ Decision** |
| 4 | `acctfname` | varchar | `firstName` | varchar | Direct | Store null | Overwrite |
| 5 | `subacctnm` | varchar | `lastName` | varchar | Direct (**❓**) | Store null | Overwrite |
| 6 | — | — | `roleId` | FK → Role | Default: client role | — | Never overwrite |
| 7 | — | — | `companyId` | FK → Company | Default: `COM-00000001` | — | Never overwrite |
| 8 | — | — | `contactId` | FK → Contact | Link to synced Contact | — | Update |
| 9 | — | — | `password` | varchar | `SUS8_DEFAULT_PASSWORD` (hashed) | — | Never overwrite |

**Lookup key**: `username` (= `acctno`), secondary: `email`
**ID generation**: `USR-{sequence}`

> [!WARNING]
> **Critical conflict: email vs username lookup**.
> If User A exists with `username=0498002` and User B exists with `email=john@test.com`, 
> and the datalake row has BOTH `acctno=0498002` AND `inetmail=john@test.com` but they map to DIFFERENT users,
> which wins? This is a **split identity conflict** that current code doesn't handle.

#### 3.1.4 → `Account` entity

| # | Redshift Column | Type | → DB Column | Type | Transform | If Null | If Conflict |
|---|---|---|---|---|---|---|---|
| 1 | `acctno` | varchar | `id` | varchar(20) PK | Direct (use acctno as ID) | ❌ SKIP | Key = update |
| 2 | `acctfname` | varchar | `name` | varchar(255) | Direct | Store null | Overwrite |
| 3 | `subacctnm` | varchar | `shortName` | varchar(70) | Truncate | Store null | Overwrite |
| 4 | `acctgrpcd` | varchar | `accountGroupId` | FK → AccountGroup | Lookup by code (e.g., `IROBO`) | ❌ SKIP | Keep existing |
| 5 | `dtacctopen` | date | `openDate` | date | Parse | Store null | Overwrite |
| 6 | `acctstat` | char(1) | `status` | enum EntityStatus | `A`→ACTIVE, `C`→CLOSED | ACTIVE | **Overwrite** |
| 7 | `prtstmt` | char(1) | `statementPrintType` | varchar(20) | `E`→electronic, `P`→paper | Store null | Overwrite |
| 8 | — | — | `contactId` | FK → Contact | Link to synced Contact | — | Update |
| 9 | — | — | `agentId` | FK → Agent | From `olocation`/TR code parse | null | **❓ Auto-assign?** |

**Lookup key**: `id` (= `acctno`)
**ID generation**: Use `acctno` directly as PK

#### 3.1.5 → `ClientAccount` junction

| # | Source | → DB Column | Transform |
|---|---|---|---|
| 1 | Created Client ID | `clientId` | FK |
| 2 | Created Account ID (= acctno) | `accountId` | FK |
| 3 | — | `approveMode` | `Single` (default, `Joint` if joint holders exist) |
| 4 | — | `priority` | `1` (primary holder) |

**Unique constraint**: `(clientId, accountId)` — skip if already exists

---

### 3.2 Pipeline P3: Holdings Sync (`vw_subs8_pw_shldg` → Production)

#### 3.2.1 → `Instrument` entity (auto-create if not exists)

| # | Redshift Column | Type | → DB Column | Type | Transform | If Null | If Conflict |
|---|---|---|---|---|---|---|---|
| 1 | `prodcd` | varchar | `id` | varchar(20) PK | Direct (use as ID) | ❌ SKIP | Key = update |
| 2 | `instrument_name` | varchar | `name` | varchar(255) | Direct | ❌ SKIP | Overwrite |
| 3 | `instrument_name` | varchar | `shortName` | varchar(200) | Truncate | — | Overwrite |
| 4 | `ticker_code` | varchar | `ticker` | varchar(100) | Direct | Store null | Overwrite |
| 5 | `isin` | varchar | `isin` | varchar(100) | Direct | Store null | Overwrite |
| 6 | `mrktcd` | varchar | `market` | enum Market | Map: `ASX`→`asx`, `SGX`→`sgx` | **❓ ERROR** | Keep existing |
| 7 | `instrument_class_code` | varchar | `productClass` | varchar(20) | Direct (e.g., `Z`) | Store null | Overwrite |
| 8 | `instrument_type` | varchar | `productType` | enum InstrumentType | Map: `EQUITY`→**❓** | **❓ ERROR** | Keep existing |
| 9 | `currency_code` | varchar | `currency` | varchar(5) | Direct | Store null | Overwrite |
| 10 | — | — | `status` | enum | ACTIVE | — | Never overwrite |

> [!WARNING]
> **Enum mapping issues detected:**
> - Datalake `mrktcd=ASX` → enum `Market.ASX = 'asx'` ✅ (exists)
> - But what if datalake sends `mrktcd=JSE` (Johannesburg)? → **❌ enum mismatch, no mapping**
> - Datalake `instrument_type=EQUITY` → closest is `InstrumentType.COMMON_STOCK`? or `PREFERRED_STOCK`? → **❓ ambiguous**
> - Datalake `instrument_class_code=Z` → no mapping defined → store raw?

#### 3.2.2 → `AccountHolding` entity

| # | Redshift Column | Type | → DB Column | Type | Transform | If Null | If Conflict |
|---|---|---|---|---|---|---|---|
| 1 | — | — | `id` | PK | Generate `HLD-{seq}` | — | — |
| 2 | `acctno` | varchar | `accountId` | FK → Account | Direct lookup | ❌ ERROR (orphan) | — |
| 3 | `prodcd` | varchar | `instrumentId` | FK → Instrument | Lookup/create from 3.2.1 | ❌ ERROR | — |
| 4 | `ctrparty` | varchar | `counterParty` | varchar | Direct | Store null | Overwrite |
| 5 | `currency_code` | varchar | `fCurrency` | varchar(5) | Direct | ❌ ERROR | Overwrite |
| 6 | `currency_code` | varchar | `bCurrency` | varchar(5) | **❓ same?** | — | Overwrite |
| 7 | — | — | `fbCurrRate` | decimal | **❓ not in view** | Default 1.0? | — |
| 8 | `totcdsqt` | decimal | `quantity` | decimal(25,7) | Direct | ❌ ERROR | **Overwrite** |
| 9 | `closeprice` | decimal | `fLastDonePrice` | decimal(25,7) | Direct | Store null | Overwrite |
| 10 | `closeprice` | decimal | `bLastDonePrice` | decimal(25,7) | **❓ same?** | Store null | Overwrite |
| 11 | — | computed | `fValue` | decimal | `quantity * closeprice` | Compute | Overwrite |
| 12 | `date` | date | `lastBizDate` | date | Parse | ❌ ERROR | Overwrite |
| 13 | — | — | `tradeSource` | varchar | `'SUS8'` (constant) | — | — |

**Unique constraint**: `(tradeSource, accountId, lastBizDate, instrumentId)`
**Sync strategy**: **UPSERT** — update if same UniqueKey exists, insert if new

> [!IMPORTANT]
> **Missing data in view:**
> - `bCurrency` (base currency) — not in view, only `currency_code`
> - `fbCurrRate` (FX rate) — not in view
> - `bLastDonePrice` — not in view (only `closeprice` available)
> - These are REQUIRED (non-nullable) in production entity
> → Need to either: make them nullable, compute/default, or get from another source

---

### 3.3 Pipeline P1: TR Sync (`vw_subs8_pw_tr` → Production)

#### → `Agent` entity + `Contact` entity

| # | Redshift Column | Type | → DB Column (Agent) | Transform |
|---|---|---|---|---|
| 1 | `dealercd` | varchar | `id` (PK) | Use as ID: `AGT-{dealercd}` |
| 2 | `dealercd` | varchar | `shortName` | Direct |
| 3 | — | — | `name` | `'TR ' + dealercd` |
| 4 | `idnumber` | varchar | `nric` | Direct |
| 5 | — | — | `branchId` | Default branch (needs config) |
| 6 | — | — | `tradeSource` | `TradeSource.INTERNAL` |
| 7 | `inetmail` | varchar | → Contact.`email` | Create linked Contact |
| 8 | `idissccd` | varchar | → Contact.`country` | |

**Then → `TrCode` entity:**

| # | Source | → DB Column | Transform |
|---|---|---|---|
| 1 | `dealercd` | `code` | Direct |
| 2 | `dealercd` | `name` | `'TR ' + dealercd` |
| 3 | Created Agent ID | `agentId` | FK |
| 4 | — | `status` | ACTIVE |

---

## 4. Conflict Resolution

### 4.1 Resolution Matrix

| Scenario | Lookup Strategy | Resolution | Rationale |
|---|---|---|---|
| **User: same acctno** | `findByUsername(acctno)` | UPDATE (selective fields) | Acctno is primary key from source |
| **User: same email, diff acctno** | `findByEmail(email)` | **❓ DECISION NEEDED** | Could be: same person new account, or data error |
| **User: acctno match, email changed** | `findByUsername(acctno)` | Update email? **❓** | Email may have changed legitimately |
| **Client: same NRIC** | `findByNric(nric)` | UPDATE existing Client | NRIC is unique identifier |
| **Account: same acctno** | `findById(acctno)` | UPDATE | Acctno is PK |
| **Account: status closed** | Check `acctstat` | Set `EntityStatus.CLOSED` | Respect source of truth |
| **Holding: same UK** | UK = `(tradeSource, accountId, date, instrumentId)` | UPSERT (update qty, price) | Latest data wins |
| **Instrument: same prodcd** | `findById(prodcd)` | UPDATE (name, price etc.) | Keep latest |
| **TR: same dealercd** | `findByCode(dealercd)` | UPDATE | |
| **Orphan holding** | Account not found for `acctno` | **❓ SKIP or ERROR** | Cannot create holding without account |

### 4.2 Duplicate Source Rows

Datalake `vw_robo_acct` returns **duplicate rows** for the same `acctno` (observed in CSV: 0498109, 0498606, 0498739 appear 2+ times).

**Proposed handling:**

```
1. Group rows by acctno
2. If multiple rows with same acctno:
   a. If all data identical → deduplicate (take first)
   b. If data differs (e.g., different olocation):
      - Take row with most recent dtacctopen? 
      - Or merge non-null fields?
      - ❓ DECISION NEEDED
3. Log duplicate rows in ImportBatchDetail with WARNING status
```

### 4.3 Joint Account Handling

Each account row may have:
- Primary customer: `custkey`, `custfname`, `idnumber`
- Joint holder 1: `custkeyj1`, `custfnam01`, `idnumber01`
- Joint holder 2: `custkeyj2`, `custfnam02`, `idnumber02`

**Creates multiple entities:**

```
1 Row in vw_robo_acct (with joint holders) ──►
   Client 1 (primary) ──► ClientAccount (priority=1, approveMode=Joint)
   Client 2 (joint 1)  ──► ClientAccount (priority=2, approveMode=Joint)
   Client 3 (joint 2)  ──► ClientAccount (priority=3, approveMode=Joint)
   Account (1)
   Contact (1 per client, or shared)
   User (1, primary only? or all joint holders?)
```

> **❓ Decision:** Do joint holders get User accounts (can log in)?
> Or only primary customer?

---

## 5. Entity Relationship Graph

### 5.1 Entities Affected by Sync

```mermaid
graph TD
    subgraph "Sync Creates/Updates"
        USR[User]
        CLN[Client]
        ACC[Account]
        CON[Contact]
        AGT[Agent]
        TRC[TrCode]
        INS[Instrument]
        HLD[AccountHolding]
        CA[ClientAccount]
        TCA[TrCodeAccount]
    end
    
    subgraph "Pre-existing (NOT synced)"
        CMP[Company]
        BRN[Branch]
        ROL[Role]
        AG[AccountGroup]
    end
    
    USR -->|companyId| CMP
    USR -->|roleId| ROL
    USR -->|contactId| CON
    CLN -->|userId| USR
    CLN -->|contactId| CON
    ACC -->|accountGroupId| AG
    ACC -->|agentId| AGT
    ACC -->|contactId| CON
    AGT -->|branchId| BRN
    AGT -->|userId| USR
    AGT -->|contactId| CON
    TRC -->|agentId| AGT
    CA -->|clientId| CLN
    CA -->|accountId| ACC
    TCA -->|trCodeId| TRC
    TCA -->|accountId| ACC
    HLD -->|accountId| ACC
    HLD -->|instrumentId| INS
```

### 5.2 Prerequisite Entities (must exist before sync)

| Entity | Required For | How Created |
|---|---|---|
| `Company` (COM-00000001) | All Users | Seed data (manual) |
| `Role` (client role) | All Users | Seed data (manual) |
| `Branch` (default branch) | All Agents | Seed data (manual) |
| `AccountGroup` (IROBO) | All Accounts | **❓ Seed or auto-create?** |

---

## 6. Error Handling & Recovery

### 6.1 Error Strategy: **Per-Record Continue + Track**

```
For each record in batch:
  try:
    1. Validate fields (format, required, type)
    2. Check conflicts (lookup existing)
    3. Create/Update entities
    4. Record → ImportBatchDetail(status=SUCCESS)
  catch:
    1. Rollback THIS record's transaction (not entire batch)
    2. Record → ImportBatchDetail(status=ERROR, errorMessage=...)
    3. Continue to next record
    
After all records:
  Update ImportBatch with totals (success/error counts)
```

### 6.2 Error Categories

| Category | Example | Handling | Retry? |
|---|---|---|---|
| **VALIDATION** | Missing email, invalid date format | Skip record, log error | No (data issue) |
| **CONFLICT** | Duplicate key, split identity | Configurable resolution | No |
| **REFERENCE** | AccountGroup not found, orphan holding | Skip record, log error | Yes (after prereq created) |
| **TRANSFORM** | Enum mismatch (unknown market), number overflow | Skip field or record | No (mapping issue) |
| **EXTERNAL** | Onboarding API timeout, Keycloak down | Mark record PENDING, retry later | Yes (transient) |
| **SYSTEM** | DB connection lost, out of memory | Abort batch, mark FAILED | Yes (infra) |

### 6.3 Transaction Scope

| Scope | Behavior | Use When |
|---|---|---|
| **Per-record** (recommended) | Each record in its own transaction. Failures don't affect others. | Normal sync |
| **Per-entity-group** | All entities for one source row (Contact + Client + User + Account) in one transaction | When entity relationships must be atomic |
| **Per-batch** | All-or-nothing for entire batch | Never recommended (too risky with 1000+ rows) |

### 6.4 Rollback Rules

If a **per-entity-group** transaction fails mid-way:

```
Creating: Contact → Client → User → Account → ClientAccount

If User creation fails:
  → Rollback: delete Client, delete Contact (created in this group)
  → Keep: nothing persisted for this row
  
If Account creation fails:
  → Rollback: delete User, Client, Contact (all created in this group)
  → OR: keep User+Client (valid on their own), skip Account
  → ❓ DECISION NEEDED
```

---

## 7. Trigger Mechanisms

### 7.1 Supported Triggers

| Trigger | How | Who | When | Batch Type |
|---|---|---|---|---|
| **CRON job** | NestJS `@Cron('0 0 2 * * *')` | System | Daily 2AM (configurable) | `source=CRON` |
| **Manual CLI** | `bun run sync:sus8 [--pipeline P1\|P2\|P3\|all] [--limit N]` | Developer | On demand | `source=CLI` |
| **Admin UI** (planned) | `POST /v1/sync/trigger` → button in admin dashboard | Admin user | On demand | `source=ADMIN_UI` |
| **CSV Upload** (planned) | `POST /v1/import` → file upload in `/import` page | Admin user | On demand | `source=CSV_UPLOAD` |

### 7.2 Concurrency Protection

```
Before starting sync:
  1. Check parameter: SUS8_SYNC_LOCK = true?
     → Yes: abort ("sync already in progress")
     → No: set SUS8_SYNC_LOCK = true
  2. Create ImportBatch(status=PROCESSING)
  3. Execute sync pipeline
  4. Update ImportBatch(status=COMPLETED|FAILED)
  5. Set SUS8_SYNC_LOCK = false
```

> Prevent concurrent syncs that would cause double-creation or conflict.

### 7.3 Pipeline Selection

Admin should be able to choose WHICH pipeline to run:

```
┌─────────────────────────────────┐
│  Sync Control Panel             │
│                                 │
│  □ P1: Trading Reps      [Run] │
│  □ P2: Accounts & Users  [Run] │
│  □ P3: Holdings          [Run] │
│  □ P4: Activity          [Run] │
│                                 │
│  [Run Selected]  [Run All]      │
│                                 │
│  Schedule: 2AM daily            │
│  Last sync: 2026-04-07 02:00   │
│  Status: ✅ Completed           │
└─────────────────────────────────┘
```

---

## 8. Batch Tracking & History

### 8.1 Import Batch Record

Every sync operation creates a batch record:

```sql
-- ImportBatch (header)
INSERT INTO import_batches VALUES (
  id = 'IMP-20260407-001',
  import_type = 'ACCOUNT',         -- ACCOUNT | HOLDING | AGENT | MOVEMENT
  file_name = 'vw_robo_acct @ 2026-04-07T02:00:00Z',
  status = 'PROCESSING',           -- PENDING → PROCESSING → COMPLETED | FAILED
  total_records = 1282,
  processed_records = 0,           -- incremented as records process
  error_records = 0,               -- incremented on errors
  started_at = NOW(),
  completed_at = NULL,
  error_message = NULL,
  source = 'CRON',                 -- ❓ Need to add column: CRON | CLI | ADMIN_UI | CSV_UPLOAD
  pipeline = 'P2',                 -- ❓ Need to add column
  created_by = 'SYSTEM'
);
```

### 8.2 Import Batch Detail (per row)

```sql
-- ImportBatchDetail (per source row)
INSERT INTO import_batch_details VALUES (
  id = UUID,
  batch_id = 'IMP-20260407-001',
  row_number = 42,
  status = 'SUCCESS',              -- PENDING → SUCCESS | ERROR | WARNING | SKIPPED
  raw_data = '{"acctno":"0498002","inetmail":"john@test.com",...}',
  error_message = NULL,
  entities_created = '["USR-001","CLN-001","ACC-0498002"]',  -- ❓ Need to add
  entities_updated = '["CON-001"]',                          -- ❓ Need to add
  processing_time_ms = 45                                     -- ❓ Need to add
);
```

### 8.3 Admin UI — Sync History View

| Column | Description |
|---|---|
| Batch ID | Clickable → detail page |
| Pipeline | P1/P2/P3/P4 |
| Source | CRON / CLI / Admin / CSV |
| Started | Timestamp |
| Duration | ms / s / min |
| Total | Total records from source |
| ✅ Success | Records successfully synced |
| ⚠️ Warning | Records synced with warnings (e.g., missing optional fields) |
| ❌ Error | Records failed |
| ⏭ Skipped | Records skipped (dedup, no email, etc.) |
| Status | PROCESSING / COMPLETED / FAILED |

---

## 9. Data Validation Rules

### 9.1 Per-Field Validation

| Field | Rule | On Failure |
|---|---|---|
| `inetmail` | Must be valid email format, lowercase, trimmed | SKIP entire record |
| `acctno` | Must be non-empty, alphanumeric | SKIP entire record |
| `dtacctopen` | Must be valid date, not in future | Store null, WARNING |
| `dtbirth` | If `1900-01-01` → treat as null | Transform to null |
| `dtacclosed` | If present → implies closed account | Set status accordingly |
| `acctstat` | Must be `A` or `C` | Default to `A`, WARNING |
| `inetmail` | Length ≤ 255 | Truncate, WARNING |
| `corraddr1-5` | Length ≤ 40 | Truncate, WARNING |
| `custfname` | Length ≤ 255 | Truncate, WARNING |
| `phone`/`phone1` | Length ≤ 25 | Truncate, WARNING |
| `idnumber` | Non-empty if `idissccd` present | Store null, WARNING |
| `totcdsqt` (holdings) | Must be positive decimal | ERROR |
| `closeprice` (holdings) | Must be non-negative decimal | Store null, WARNING |

### 9.2 Cross-Field Validation

| Rule | Fields | On Failure |
|---|---|---|
| Closed account must have close date | `acctstat=C` + `dtacclosed` | WARNING (proceed anyway) |
| Joint holder must have ID | `custkeyj1` + `idnumber01` | Skip joint holder, WARNING |
| Holdings account must exist | `acctno` in holding → Account table | ERROR (orphan) |
| Holdings instrument must be creatable | `prodcd` + `instrument_name` | ERROR |
| TR must have email or ID | `inetmail` or `idnumber` in TR | SKIP record |

---

## 10. Extensibility Design

### 10.1 Handle Datalake Schema Changes

```typescript
// Registry pattern — add new pipeline without modifying existing code
interface SyncPipeline {
  readonly name: string;
  readonly sourceView: string;
  readonly targetEntities: string[];
  readonly dependsOn: string[];
  
  extract(limit: number, offset: number): Promise<RawRecord[]>;
  validate(record: RawRecord): ValidationResult;
  transform(record: RawRecord): StagingRecord;
  promote(staged: StagingRecord): Promise<PromotionResult>;
}

// Each pipeline is independent, registered at module startup
class SyncRegistry {
  private pipelines: Map<string, SyncPipeline> = new Map();
  
  register(pipeline: SyncPipeline): void;
  getPipeline(name: string): SyncPipeline;
  getExecutionOrder(): SyncPipeline[]; // respects dependsOn
}
```

### 10.2 Handle Database Schema Changes

```typescript
// Field mapping is data-driven, not hardcoded
interface FieldMapping {
  sourceColumn: string;
  targetColumn: string;
  transform: 'direct' | 'lowercase' | 'truncate' | 'enum_map' | 'date_parse' | 'custom';
  transformConfig?: {
    maxLength?: number;
    enumMap?: Record<string, string>;
    nullValues?: string[];      // e.g., ['1900-01-01', 'N/A', '']
    customFn?: string;          // reference to registered transform function
  };
  required: boolean;
  onNull: 'skip_record' | 'store_null' | 'default_value';
  defaultValue?: unknown;
  onConflict: 'overwrite' | 'keep_existing' | 'merge' | 'error';
}
```

### 10.3 Handle Datalake Errors

| Scenario | Mitigation |
|---|---|
| Redshift connection timeout | Retry with exponential backoff (3 attempts) |
| Redshift returns 0 rows | Log WARNING, don't delete existing data |
| Redshift schema changed (missing column) | Fail fast, log ERROR with column name |
| Redshift new column added | Ignore new columns (forward compatible) |
| Redshift returns malformed data | Per-record validation catches, logs per-row error |

### 10.4 Configuration-Driven Sync

```typescript
// All sync behavior configurable via system parameters or env vars
interface SyncConfig {
  // Core
  enabled: boolean;
  cronSchedule: string;
  chunkSize: number;
  
  // Behavior
  onUserConflict: 'update_selective' | 'skip' | 'overwrite_all';
  onAccountClosed: 'deactivate' | 'skip' | 'keep_active';
  onOrphanHolding: 'skip' | 'error' | 'create_placeholder_account';
  onEnumMismatch: 'skip_field' | 'skip_record' | 'store_raw';
  
  // Field selection
  userFieldsToUpdate: string[];      // e.g., ['firstName', 'email', 'contactId']
  userFieldsNeverUpdate: string[];   // e.g., ['password', 'roleId', 'companyId']
  
  // External integrations
  callOnboardingApi: boolean;
  callKeycloak: boolean;
  defaultPassword: string;
  defaultRoleId: string;
  defaultCompanyId: string;
  defaultBranchId: string;
  defaultAccountGroupId: string;
}
```

---

## 11. Open Questions

### Critical (blocks design)

| # | Question | Impact |
|---|---|---|
| **C1** | Email conflict: User A has acctno, User B has email, datalake row has both mapping to different users — which wins? | Split identity conflict |
| **C2** | Should joint holders get User accounts (can login) or just Client records? | Identity model |
| **C3** | When acctstat=C, deactivate user + client + account? Or only account? | Status cascade |
| **C4** | On existing user with admin-modified data: overwrite with datalake or keep manual changes? | Data ownership |
| **C5** | Orphan holdings (acctno not in system) — skip or auto-create placeholder account? | Holdings sync |
| **C6** | `bCurrency`, `fbCurrRate`, `bLastDonePrice` NOT in holdings view — required in DB. Default values or make nullable? | Schema change needed |

### Important (affects implementation)

| # | Question | Impact |
|---|---|---|
| **I1** | Duplicate acctno in source: take first, latest, or merge? | Dedup logic |
| **I2** | AccountGroup `IROBO` — pre-seed or auto-create? | Setup dependency |
| **I3** | TR-to-Account auto-assignment from `olocation` field? | TR sync scope |
| **I4** | Holdings sync: full replace per date or upsert? | Performance & data integrity |
| **I5** | Should `ImportBatch`/`ImportBatchDetail` schema be extended for tracking sync details? | Schema migration needed |
| **I6** | `instrument_type=EQUITY` mapping to which `InstrumentType` enum value? | New enum value needed? |

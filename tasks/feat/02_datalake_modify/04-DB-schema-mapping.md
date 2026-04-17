# 04 — DB Schema Mapping (Summary)

> **Purpose**: Confirm that we are putting the right datalake column into the right Robo DB column. Only the **business-critical fields** are listed here. Full per-field mapping (with transforms, conflict rules, joint holders) lives in [`05-low-level-design.md`](./05-low-level-design.md) section 3.
> **Read after**: [03-dataflow.md](./03-dataflow.md) — **Read next**: [client-reply.md](./client-reply.md)

---

## 1. Pipeline → table summary

| Pipeline | Source View (Redshift) | Staging Tables | Production Tables (Postgres) |
|---|---|---|---|
| **P1 — TR** | `vw_subs8_pw_tr` | `imp_agents` | `agent`, `tr_code`, `contact` |
| **P2 — Account** | `vw_robo_acct` | `imp_clients`, `imp_accounts` | `user`, `client`, `contact`, `account`, `client_account` |
| **P3 — Holdings** | `vw_subs8_pw_shldg` | `imp_acc_holdings`, `imp_instruments` | `instrument`, `account_holding` |
| **P4 — Activity** | `vw_subs8_pw_acty09` | `imp_acc_movements` | `account_movement` |

---

## 2. P2 — Accounts & Users (the largest pipeline)

`vw_robo_acct` has 42 columns. Below are the **critical** ones grouped by the entity they populate.

### 2.1 → `Contact` entity

| Source column | Target column | Transform | Notes |
|---|---|---|---|
| `inetmail` | `email` | lowercase + trim | **Required** — row skipped if empty |
| `custfname` | `name` | direct | Display name |
| `phonecty` + `phone` | `tel1Country` + `tel1` | direct | Primary phone |
| `phone1cty` + `phone1` | `tel2Country` + `tel2` | direct | Secondary phone |
| `corraddr1` … `corraddr5` | `addr1` … `addr5` | direct (truncate to 40 chars) | 5 address lines |
| `corrpostcd` | `postcode` | direct | |
| `corrstate` | `state` | direct | |
| `corrcouty` | `country` | direct | 2-char country code |

Lookup key: `email`. Generated ID: `CON-{sequence}`.

### 2.2 → `Client` entity

| Source column | Target column | Transform | Notes |
|---|---|---|---|
| `custfname` | `name` + `shortName` | direct (truncate `shortName` to 70 chars) | |
| `idnumber` | `nric` | direct | National ID |
| `idissccd` | `country` | direct | Country of issue |
| `dtbirth` | `dateOfBirth` | parse date, **null if `1900-01-01`** | Placeholder DOB ignored |
| `acctstat` | `status` | `A`→ACTIVE, `C`→CLOSED | Cascade — see Q2 |

Lookup key: `nric`. Generated ID: `CLN-{sequence}`.

### 2.3 → `User` entity

| Source column | Target column | Transform | Notes |
|---|---|---|---|
| `acctno` | `username` + `referenceId` | direct | **Primary lookup key** |
| `inetmail` | `email` | lowercase + trim | Secondary lookup key |
| `acctfname` | `firstName` | direct | |
| `subacctnm` | `lastName` | direct | |
| (default) | `roleId` | client role (config) | Never overwritten on update |
| (default) | `companyId` | `COM-00000001` (config) | Never overwritten |
| (default) | `password` | `SUS8_DEFAULT_PASSWORD` hashed | Never overwritten |

Lookup key: `username` (= `acctno`), fallback `email`. Generated ID: `USR-{sequence}`.

### 2.4 → `Account` entity

| Source column | Target column | Transform | Notes |
|---|---|---|---|
| `acctno` | `id` (PK) | direct — `acctno` IS the primary key | |
| `acctfname` | `name` | direct | |
| `subacctnm` | `shortName` | truncate to 70 | |
| `acctgrpcd` | `accountGroupId` | lookup by code (e.g. `IROBO`) | Row skipped if not seeded |
| `dtacctopen` | `openDate` | parse date | |
| `acctstat` | `status` | `A`→ACTIVE, `C`→CLOSED | Same value as Client |
| `prtstmt` | `statementPrintType` | `E`→electronic, `P`→paper | |

Lookup key: `id` (= `acctno`).

### 2.5 → `ClientAccount` (junction table)

Links one Client to one Account. For joint holders, multiple `ClientAccount` rows are created, one per holder, with `priority=1` for primary and `2`/`3` for joint 1/joint 2.

---

## 3. P3 — Holdings

`vw_subs8_pw_shldg` has 14 columns and 2 sample rows in production today (1 account: `0498002`).

### 3.1 → `Instrument` entity (auto-create if not exists)

| Source column | Target column | Transform |
|---|---|---|
| `prodcd` | `id` (PK) | direct |
| `instrument_name` | `name` + `shortName` | direct (truncate `shortName`) |
| `ticker_code` | `ticker` | direct |
| `isin` | `isin` | direct |
| `mrktcd` | `market` (enum) | `ASX`→`asx`, `SGX`→`sgx`, etc. — fails on unknown values |
| `instrument_type` | `productType` (enum) | `EQUITY`→? — **mapping not finalised, see gotcha #4** |
| `currency_code` | `currency` | direct |

### 3.2 → `AccountHolding` entity

| Source column | Target column | Transform |
|---|---|---|
| `acctno` | `accountId` (FK) | lookup; row errors if Account missing |
| `prodcd` | `instrumentId` (FK) | lookup or auto-create from §3.1 |
| `totcdsqt` | `quantity` | direct decimal |
| `closeprice` | `fLastDonePrice` | direct decimal |
| `currency_code` | `fCurrency` | direct |
| `date` | `lastBizDate` | parse date |
| `ctrparty` | `counterParty` | direct |
| (constant) | `tradeSource` | always `'SUS8'` |

**Unique constraint** (used as upsert key): `(tradeSource, accountId, lastBizDate, instrumentId)` — same instrument on the same account on the same business date is updated, not duplicated.

---

## 4. P1 — Trading Reps

`vw_subs8_pw_tr` has 4 columns and ~100 rows.

### 4.1 → `Agent` + `TrCode` + `Contact`

| Source column | Target | Transform |
|---|---|---|
| `dealercd` | `Agent.id` | use as PK directly (`AGT-{dealercd}`) |
| `dealercd` | `TrCode.code` | direct |
| `idnumber` | `Agent.nric` | direct |
| `inetmail` | `Contact.email` | lowercase + trim |
| `idissccd` | `Contact.country` | direct |

Each TR row creates one `Agent` (with linked `Contact`) and one `TrCode`. If the email matches an existing user, the agent can optionally be linked to that user (decision deferred to implementation).

---

## 5. Data quality gotchas (heads-up before you say yes)

| # | Gotcha | What we plan to do |
|---|---|---|
| 1 | `dtbirth = 1900-01-01` on every row | Treat as NULL — known placeholder, not real DOB |
| 2 | Same `acctno` appears in **multiple rows** (e.g. `0498109`, `0498606`, `0498739` each appear 2+ times) | Take first occurrence, log subsequent rows as WARNING — see Qc |
| 3 | Holdings view does **not** include `bCurrency`, `fbCurrRate`, or `bLastDonePrice` — but these are required columns in the production `account_holding` table | Two options: (a) make them nullable in the DB schema, (b) default them (`bCurrency = fCurrency`, `fbCurrRate = 1.0`, `bLastDonePrice = fLastDonePrice`). Recommended: option (b). |
| 4 | `instrument_type = 'EQUITY'` does not exactly match any value in our `InstrumentType` enum | We will map `EQUITY` → `COMMON_STOCK`. If you'd prefer a new enum value `EQUITY`, tell us in the appendix of [client-reply.md](./client-reply.md). |
| 5 | `instrument_class_code = 'Z'` has no documented meaning | Stored raw in `productClass` for now |
| 6 | `vw_subs8_pw_acty09` returns "permission denied" for our service account | P4 is blocked until SELECT is granted to `sit_svc_robo` — see Qe |
| 7 | `vw_subs8_pw_trust` has 0 rows and contains an unnamed column (`?column?`) | Pipeline deprioritised, not in scope today |
| 8 | Some sample rows show masked values (e.g. `S91******`) | Unknown whether masking happens at Redshift level or during the export. We will treat masked values as opaque strings. |

---

## 6. Where to find the full mapping

This file lists ~30 of the ~60 fields across the 4 pipelines — the ones the client most needs to verify. The remaining fields (joint holders, audit columns, secondary lookups, full conflict matrix, validation rules, error categories) are documented in:

📄 [`05-low-level-design.md`](./05-low-level-design.md) — sections 3 (mapping), 4 (conflict resolution), 6 (error handling), 9 (validation rules).

If anything in this summary looks wrong, please point us at the row in [client-reply.md](./client-reply.md) Q&A section or write a free-text note. We will fix the mapping before implementation, not after.

---

**Next**: Open [client-reply.md](./client-reply.md) and answer the **5 critical** yes/no questions.

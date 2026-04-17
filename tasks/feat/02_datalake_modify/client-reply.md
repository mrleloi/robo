# Client Reply — Datalake Sync Feature

> Please answer **Yes / No** under each question. The first **5 critical decisions** block implementation — we cannot start coding until they are confirmed. The **5 appendix decisions** are nice-to-have and can be deferred.
>
> If anything is unclear, please read the linked file first:
> - [README.md](./README.md) — start here
> - [02-high-level-design.md](./02-high-level-design.md) — architecture
> - [03-dataflow.md](./03-dataflow.md) — triggers, scenarios, monitoring
> - [04-mapping.md](./04-mapping.md) — field mapping summary

---

## Critical decisions (5)

---

**1. Sync direction: One-way only (Redshift → Postgres)**

We will only READ from the SUS8 datalake, never write back. The Robo platform is a consumer of datalake data, not a producer. This eliminates the entire class of two-way merge conflicts. The Redshift connection uses a read-only credential.

=> Yes / No

---

**2. Account closure cascade: When `acctstat = C` (Closed) in datalake, deactivate the User, Client, and Account in Robo**

Today the sync ignores `acctstat`, so closed accounts in the datalake still appear active in Robo. We recommend cascading the closure to all three entities so the platform's status matches the source of truth.

=> Yes / No
If no, what should happen instead? (e.g., only deactivate the Account but keep the User active for read-only login)

---

**3. Update policy: Selective field update only (never overwrite admin-edited fields)**

For users that already exist in Robo, the sync will only update a whitelist of fields (phone, address, name, email, etc.). It will never touch admin-managed fields like role, company, password, or Keycloak subject ID.

Default protected list (NEVER updated by sync):
- `roleId`
- `companyId`
- `password`
- `keycloakSubjectId`

=> Yes / No
If no, please tell us which fields you want sync to overwrite (or "all").

---

**4. Joint holders: Create one Client + ClientAccount per holder, but only ONE User account (primary holder only can log in)**

Each row in `vw_robo_acct` can carry up to 3 holders (primary + 2 joint). We will create:
- One `Client` record per holder (3 if all present)
- One `ClientAccount` link per holder, with `priority=1` for primary, `2`/`3` for joints
- Only the **primary** holder gets a `User` (can authenticate / log in)

Joint holders are visible in the system but cannot log in independently.

=> Yes / No
If no, should joint holders also get User accounts?

---

**5. Per-record error handling: Continue processing on per-row failures (no batch rollback)**

If row 42 fails validation or hits a conflict, the sync logs the error to `ImportBatchDetail` and continues with row 43. The batch finishes with success/error counts so the admin can see exactly what failed.

The alternative — rollback the entire batch on any single error — was considered but rejected: with 1,282+ rows per sync, one bad row would block all the good ones.

=> Yes / No

---

## Summary of what we will build (if Yes to all 5)

- Finish **P2 (Account/User sync)** — add Client, Contact, Account, ClientAccount creation; honour status cascade and selective update policy
- Build **P3 (Holdings sync)** — pull `vw_subs8_pw_shldg`, auto-create Instruments, upsert AccountHoldings
- Build **P1 (TR sync)** — pull `vw_subs8_pw_tr`, create Agent + TrCode + Contact
- Build the missing backend `/v1/import` API — wire to the existing Admin Import UI
- Add an **"Sync Now"** button on `/import` (Admin UI trigger)
- Keep the daily 2 AM CRON, gated by `SUS8_SYNC_ENABLED`
- Per-batch and per-row tracking via `ImportBatch` / `ImportBatchDetail`, visible in `/import`
- **P4 (Activity sync)** is parked until you grant SELECT permission on `vw_subs8_pw_acty09` — see Qe in the appendix

---

## Appendix — Nice-to-have decisions (can defer)

These do not block implementation. Answer if you have a preference; otherwise we will go with the recommended option.

---

**A. Pipeline build order: P2 (Accounts) → P3 (Holdings) → P1 (TRs) → P4 (Activity if granted)**

Recommended order based on dependency chain and business value: Accounts first (foundation), then Holdings (highest user value), then TRs, then Activity.

=> Yes / No

---

**B. Trigger methods enabled: CRON (2 AM daily) + Manual CLI + Admin UI button**

All three trigger paths will be available. CRON for automation, CLI for ops/dev, UI button for admin self-service. CSV upload via Import UI is also planned but lower priority.

=> Yes / No

---

**C. Duplicate `acctno` handling: Take first occurrence, log duplicates as WARNING**

The datalake currently shows real duplicate rows (e.g. `0498109` appears 2 times with slightly different data). We will use the first row encountered and log the rest as WARNING in `ImportBatchDetail` so you can audit them.

=> Yes / No
If no, prefer (a) take latest by `dtacctopen`, (b) merge non-null fields, or (c) error and skip the row entirely?

---

**D. Orphan holdings: Skip with ERROR (no auto-create placeholder account)**

If a row in `vw_subs8_pw_shldg` references an `acctno` that does not exist in our system, we will skip the row and log an ERROR. We will not auto-create a placeholder Account, since that would create entities with no real client behind them.

=> Yes / No

---

**E. Datalake permission: Will you grant `sit_svc_robo` SELECT on `vw_subs8_pw_acty09`?**

Activity / transaction sync is currently blocked because our service account is denied SELECT on this view. If you grant the permission, we can scope and build P4. If not, we will leave P4 out of scope and revisit later.

=> Yes / No

---

## How to send back

Edit this file directly with your **Yes** / **No** under each question. Add free-text notes anywhere you want clarification or push-back. Send the updated file to the dev team and we will start implementation as soon as the **5 critical** decisions are confirmed.

If you say Yes to all 5, we proceed exactly as described in `01-approach.md` through `04-mapping.md`. If any No, please tell us the alternative you prefer and we will revise the plan accordingly.

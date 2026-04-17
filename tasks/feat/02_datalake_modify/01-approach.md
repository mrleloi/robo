# 01 — Proposal Approach

> **Purpose**: Why this work is needed now, what we plan to deliver, and in what order.
> **Read after**: [README.md](./README.md) — **Read next**: [02-high-level-design.md](./02-high-level-design.md)

---

## 1. Why now

| Then (project init) | Now (April 2026) |
|---|---|
| SUS8 Redshift datalake was **empty** during the original build | Datalake is **returning real data** for the first time |
| Sync layer designed from **assumptions** about column names, types, and business meaning | We can **verify those assumptions** against actual rows |
| `SUS8_SYNC_ENABLED=false` — sync was never run end-to-end | Ready to switch on, but we want client agreement on edge cases first |
| Holdings, TR, and Activity sync **not built** (no data to test against) | We now know the shape of the data and can scope these properly |

The original spec is no longer enough. We need to revisit the design with the client, lock down the conflict-handling rules, and **finish the missing pipelines** so the platform can finally consume real client/holding data.

---

## 2. What we will deliver

The datalake exposes 5 views in the `utrade_robo` schema. We will treat each as a separate **sync pipeline**, building them in order of business value.

| Phase | Pipeline | Source View | Rows Available | Status Today | Effort |
|---|---|---|---|---|---|
| **P2** | Accounts & Users | `vw_robo_acct` | ~1,282 | ⚠️ **Partial** (creates User only, not Client/Account/Contact) | Medium |
| **P3** | Holdings / Allocation | `vw_subs8_pw_shldg` | 2 (sample) | ❌ Not built | Medium |
| **P1** | Trading Reps (TRs) | `vw_subs8_pw_tr` | ~100 | ❌ Not built | Small |
| **P4** | Activity / Transactions | `vw_subs8_pw_acty09` | unknown | ❌ Blocked — permission denied for `sit_svc_robo` | Small (after permission) |
| — | Trust accounts | `vw_subs8_pw_trust` | 0 | Deprioritised — empty view, unnamed columns | — |

> **Recommended build order**: **P2 → P3 → P1 → P4**.
> Holdings (P3) depends on Account (P2) existing first. TR sync (P1) is independent but lower business impact than holdings. Activity (P4) is parked until the client grants the missing SELECT permission.

---

## 3. What is already built

| Component | Where | Notes |
|---|---|---|
| Redshift connection adapter | `ms-robo-admin/.../sus8/sus8-data.adapter.ts` | Connects to Redshift via Postgres protocol, queries `vw_robo_acct` |
| User sync service | `ms-robo-admin/.../user-sync/services/user-sync.service.ts` | CRON + manual run, creates User entity, calls Onboarding API with rollback-on-failure |
| CLI sync runner | `bun run sync:sus8 [--limit N]` | One-shot manual run for ops/dev |
| Import staging tables (`imp_*`) | 11 entities in DB | Schema exists, ready for the staging pipeline to write to |
| `ImportBatch` / `ImportBatchDetail` tables | DB | Header + per-row tracking ready |
| Admin Import UI pages | `mfe-robo-admin/.../features/import/` | Dashboard, New Import, Detail pages exist |

---

## 4. What is missing

| Component | Why it matters |
|---|---|
| **Backend `/v1/import` API endpoint** | Frontend Import UI is wired to it, but the backend controller does not exist — calls 404 today |
| **Client / Contact / Account creation** in P2 | Today's User sync creates a User record but no surrounding business entities. Synced users have no portfolio/account context |
| **Holdings sync** (P3) | No code reads `vw_subs8_pw_shldg` — client portal cannot show real holdings |
| **TR sync** (P1) | Trading Reps from datalake are never imported as `Agent`/`TrCode` entities |
| **Staging-to-production promotion** | The 11 `imp_*` tables exist, but no code moves data from staging into production tables |
| **`ms-robo-dataloader` service** | Placeholder repo, no implementation |
| **Sync enabled in UAT** | `SUS8_SYNC_ENABLED=false` everywhere — needs flag flip after client confirmation |

---

## 5. What is partially built (P2 today)

The current User sync has gaps that need closing **as part of P2**:

- **Field mapping**: We map ~33 of the 42 columns from `vw_robo_acct` into an internal DTO, but only **`firstName`** is written to the DB on update. Phone, address, joint holders, account status — all read but discarded.
- **Entity creation**: Only `User` is created. `Client`, `Account`, `Contact`, `ClientAccount` are not — so synced users have no business context.
- **Conflict handling**: Same `acctno` appearing twice in source rows is not deduplicated (data shows real duplicates, e.g. `0498109` appears 2 times).
- **Joint holders**: `vw_robo_acct` returns up to 3 holders per row (`custkey`, `custkeyj1`, `custkeyj2`) but only the primary is processed.
- **Status cascade**: When `acctstat=C` (Closed) we still create the user as Active.

These gaps are listed not as new work but as **fixes to fold into P2** before we move on.

---

## 6. Out of scope (not in this proposal)

- Two-way sync (Robo → Redshift). The platform is a **read-only consumer** of the datalake.
- Real-time streaming. We use **batch sync** on a CRON schedule. Manual triggers are also supported.
- Replacing the FNZ/Tapico holdings feed entirely. Datalake holdings will sit alongside it; the relationship is one of the questions in [client-reply.md](./client-reply.md).
- A new microservice. We will keep the sync logic inside `ms-robo-admin` for now. The empty `ms-robo-dataloader` repo stays empty until there is a clear case for splitting it out.

---

**Next**: Read [02-high-level-design.md](./02-high-level-design.md) for the architecture.

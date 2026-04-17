# 02 — High-Level Design

> **Purpose**: The architecture in one read. So you can confirm the approach is sound before we look at flow and mapping detail.

---

## 1. Direction: One-way only

```
┌────────────────┐                       ┌────────────────────┐
│ SUS8 Redshift  │  ───── READ ONLY ───► │  Robo PostgreSQL    │
│ utrade_robo    │                       │  (users, clients,   │
│ (source of     │   never writes back   │   accounts, holds)  │
│  truth)        │ ◄── ✗ NOT ALLOWED ── │                     │
└────────────────┘                       └────────────────────┘
```

The Robo platform is a **consumer** of the datalake. We never write back. This is enforced two ways:

1. The Redshift connection uses a **read-only credential** (`SUS8_DB_USER` is granted SELECT only).
2. There is no code path that calls `INSERT`/`UPDATE` against the Redshift schema.

**Why this matters**: One-way removes the entire class of two-way merge conflicts. Whatever Redshift says is the source of truth for the fields it owns. The only conflicts left are *local* — what to do when our own admin has edited a field that the datalake also wants to set.

> 📌 **Decision Q1 in [client-reply.md](./client-reply.md)** asks you to confirm this direction.

---

## 2. Three-phase architecture

Every sync follows the same three phases. This is the same pattern across all 4 pipelines.

```
┌─────────────┐      ┌──────────────────┐      ┌──────────────────┐
│ 1. EXTRACT  │ ───► │ 2. STAGE +       │ ───► │ 3. PROMOTE       │
│             │      │    VALIDATE      │      │                  │
│ Read raw    │      │                  │      │ Move into real   │
│ rows from   │      │ Write to imp_*   │      │ entities         │
│ Redshift    │      │ table, validate  │      │ (user, client,   │
│ view        │      │ each row, fix    │      │  account, etc.)  │
│             │      │ types, dedup     │      │                  │
└─────────────┘      └──────────────────┘      └──────────────────┘
                            │                           │
                            ▼                           ▼
                    ImportBatchDetail            production tables
                    (per-row audit log)
```

**Why staging tables instead of writing straight to production?**

| Reason | Benefit |
|---|---|
| Validation checkpoint | Bad rows are caught and logged before they touch production |
| Audit trail | `ImportBatch` + `ImportBatchDetail` give full per-row history of every sync |
| Retry safety | If promotion fails, we can re-run promotion from staging without re-reading Redshift |
| Schema decoupling | If Redshift adds/removes a column, only the staging layer changes — production entities are insulated |
| Two-step rollback | Bad batches can be inspected in staging and dropped without touching production |

The 11 staging tables already exist in the database (`imp_clients`, `imp_accounts`, `imp_acc_holdings`, `imp_agents`, `imp_acc_movements`, `imp_acc_balances`, `imp_instruments`, `imp_exch_rates`, `imp_acc_settlements`, plus `import_batches` and `import_batch_details`). They were built day-one and are ready to use.

---

## 3. Four pipelines and their dependencies

Each Redshift view becomes one pipeline. Pipelines run in dependency order so that downstream entities (like Holdings) always find their parents (like Account) already in place.

```
┌─────────────────┐
│ P1: Trading Reps│   (independent — no parent)
│ vw_subs8_pw_tr  │
└────────┬────────┘
         │
         ▼  may auto-assign TR to account in next phase
┌──────────────────┐
│ P2: Accounts +    │  (uses TRs from P1 if auto-assignment is enabled)
│ Users + Clients   │
│ vw_robo_acct      │
└────────┬──────────┘
         │
         ▼  Holdings reference an Account → P2 must be done first
┌────────────────────┐
│ P3: Holdings        │  (auto-creates Instruments as needed)
│ vw_subs8_pw_shldg   │
└────────┬────────────┘
         │
         ▼  Movements reference Account + Instrument
┌─────────────────────┐
│ P4: Activity         │  (BLOCKED — permission denied today)
│ vw_subs8_pw_acty09   │
└─────────────────────┘
```

**Each pipeline is independent code** — they share helpers but can run individually. The admin will be able to choose **which** pipeline(s) to trigger from the UI, not just "run everything".

---

## 4. Concurrency lock

Two syncs running at the same time would cause double-creation, race conditions, and corrupted batch counts. We prevent this with a system parameter called `SUS8_SYNC_LOCK`:

```
1. Sync starts → check SUS8_SYNC_LOCK
   - If "true": abort with "sync already in progress"
   - If "false": set to "true", continue
2. Sync runs (CRON or manual)
3. Sync finishes (success OR failure) → set SUS8_SYNC_LOCK = "false"
```

**Effect**: A CRON-triggered sync at 2 AM and a manual "Sync Now" click at 2:15 AM cannot both run. Whoever holds the lock first runs, the other one cleanly aborts.

---

## 5. Configurable behaviour (no code change needed to tune)

Conflict-resolution rules are stored as configuration, not hard-coded. After launch, the client can change behaviour by updating environment variables or system parameters — no redeploy of business logic needed.

| Config knob | Example values | Used by |
|---|---|---|
| `SUS8_SYNC_ENABLED` | `true` / `false` | CRON guard |
| `SUS8_SYNC_CRON` | `0 0 2 * * *` (default 2 AM UTC) | CRON schedule |
| `SUS8_CHUNK_SIZE` | `1000` (default) | Pagination batch size |
| `onUserConflict` | `update_selective` / `skip` / `overwrite_all` | P2 update policy (see Q3 in client-reply) |
| `onAccountClosed` | `deactivate` / `skip` / `keep_active` | P2 closure cascade (see Q2) |
| `onOrphanHolding` | `skip` / `error` / `create_placeholder` | P3 missing-account behaviour (see Qd) |
| `userFieldsToUpdate` | `["firstName","lastName","email","tel1"]` | Whitelist of fields the sync may overwrite |
| `userFieldsNeverUpdate` | `["roleId","companyId","password","keycloakSubjectId"]` | Permanent protection list |

---

## 6. What this design does NOT cover

| Out of scope | Why |
|---|---|
| Real-time streaming from Redshift | We use batch (CRON + manual). The data freshness need is daily, not minutes. |
| Two-way merge | Robo never writes to Redshift. |
| Cross-pipeline transactions | Each pipeline runs in its own batch. They are not wrapped in a global transaction. |
| Auto-creating missing reference data (Branches, Roles, Companies, AccountGroups) | These are seeded once by ops. Sync fails the row with a clear error if a reference is missing. |

---

**Next**: Read [03-dataflow.md](./03-dataflow.md) to see exactly when and how this runs.

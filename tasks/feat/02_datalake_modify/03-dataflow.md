# 03 — Dataflow & Scenarios

> **Purpose**: When does the sync run, exactly what happens step-by-step, and what are the main edge cases the system handles.
> **Read after**: [02-high-level-design.md](./02-high-level-design.md) — **Read next**: [04-mapping.md](./04-mapping.md)

---

## 1. Trigger points — where can the sync start

The sync can be triggered four different ways. The first two exist today; the last two are part of this proposal.

| # | Trigger | Who fires it | When | Status today |
|---|---|---|---|---|
| 1 | **CRON job** | NestJS scheduler in `ms-robo-admin` | Daily at **2 AM UTC** (`0 0 2 * * *`, configurable) | ✅ Built |
| 2 | **Manual CLI** | Developer / ops | Ad-hoc: `bun run sync:sus8 [-- --limit 10]` | ✅ Built |
| 3 | **Admin UI button** | Admin user with `import:execute` permission | Ad-hoc — "Sync Now" button on the `/import` page | 🛠 Planned (this proposal) |
| 4 | **CSV file upload** | Admin user | Manual override / one-off correction via the existing Import UI | 🛠 Planned (this proposal) |

> **Why two manual options (UI button + CSV upload)?**
> The button triggers a fresh read from Redshift — used when the datalake has new data and we want to pull it in before the next CRON window. CSV upload lets ops fix one-off cases without going through the datalake at all (e.g. correcting a row that came in malformed).

> **Today**: `SUS8_SYNC_ENABLED` is `false` everywhere — no automated sync has ever run against the real datalake. Flipping the flag is part of go-live, not part of this proposal.

> 📌 **Decision Qb in [client-reply.md](./client-reply.md)** asks you to confirm which trigger methods to enable.

---

## 2. Step-by-step — what happens when a sync runs

This applies to **every** trigger above. CRON, CLI, UI button — they all enter the same code path.

```
START
  │
  ▼
1. Check SUS8_SYNC_ENABLED → if false, abort silently
  │
  ▼
2. Check SUS8_SYNC_LOCK → if "true", abort with "sync already in progress"
  │
  ▼
3. Set SUS8_SYNC_LOCK = "true"
  │
  ▼
4. Create ImportBatch row
   ├─ importType: ACCOUNT | HOLDINGS | AGENT | ...
   ├─ source: CRON | CLI | ADMIN_UI | CSV_UPLOAD
   ├─ pipeline: P1 | P2 | P3 | P4
   ├─ status: PROCESSING
   └─ startedAt: now
  │
  ▼
5. Loop: fetch chunk of 1000 rows from the Redshift view
   │  (paginated; default chunk size = 1000, configurable)
   │
   ▼
   For each row in chunk:
     a. Validate (email format, required fields, type ranges)
     b. Look up existing entity (by primary key from source)
     c. Insert into imp_* staging table
     d. Promote into production table(s)
     e. Write ImportBatchDetail row → SUCCESS / WARNING / ERROR / SKIPPED
     f. On error: roll back THIS row only, continue to next row
  │
  ▼
6. After all chunks processed:
   └─ Update ImportBatch
      ├─ totalRecords / processedRecords / errorRecords
      ├─ status: COMPLETED or FAILED
      └─ completedAt: now
  │
  ▼
7. Save SUS8_LAST_SYNC_TIME parameter
  │
  ▼
8. Release SUS8_SYNC_LOCK = "false"
  │
  ▼
END
```

---

## 3. Main scenarios — "what if X happens"

This is the table the client most often asks about. Each row describes a real situation we've planned for.

| Scenario | What the sync does |
|---|---|
| **New user (no acctno or email match in Robo)** | Create Contact → Client → User → Account → ClientAccount in order. Call Onboarding API to provision Keycloak. Mark row SUCCESS. |
| **Existing user (acctno match)** | Update only the whitelisted fields (e.g. phone, address, name). Never touch `roleId`, `companyId`, `password`, `keycloakSubjectId`. |
| **Existing user (email match, different acctno)** | **Decision pending — see Q1 alternative.** Default plan: prefer `acctno` lookup; if email collides with a different user, log WARNING and skip the row. |
| **Account is `acctstat=C` (closed)** | Cascade status to Account, Client, and User entities. This is **Q2** in [client-reply.md](./client-reply.md). |
| **Duplicate `acctno` in source rows** | Take the first occurrence, log subsequent ones as WARNING in `ImportBatchDetail`. Real data shows duplicates (e.g. `0498109` appears twice). |
| **Joint holders on one account** | Create one `Client` per holder + one `ClientAccount` linking each to the account, with `priority=1` for primary. Only the primary holder gets a `User` (login). This is **Q4**. |
| **Onboarding API rejects new user** (`action='reject'`) | Hard-delete the User record we just created. Mark the row ERROR with the rejection reason. Continue to next row. |
| **Holding refers to an `acctno` not in our system** | Skip the row, mark as ERROR ("orphan holding"). Sync continues. This is **Qd**. |
| **Holding has unknown `mrktcd` or `instrument_type`** | Skip the field (or the whole row, depending on config). Log WARNING. |
| **`dtbirth = 1900-01-01`** | Treat as null — known placeholder, not a real DOB. |
| **Two syncs collide (e.g. CRON + manual click)** | Second one aborts cleanly with "sync already in progress" — `SUS8_SYNC_LOCK` blocks it. |
| **Redshift connection drops mid-sync** | The current chunk's transactions roll back. ImportBatch is marked FAILED with the error. Next CRON window retries fresh. |
| **Per-record validation fails** | Skip that row, log error in `ImportBatchDetail`, continue with the next row. The whole batch is **never** rolled back for one bad row. This is **Q5**. |
| **Source row contains invalid date / number / enum** | Same as above — row marked ERROR, sync continues. |

---

## 4. Status & monitoring — where the admin can see what happened

After every sync run (CRON or manual), the result lives in two places.

### 4.1 Sync history list (`/import` page)

The Admin Import UI already exists. After this proposal lands, the dashboard lists every `ImportBatch` row:

| Column | Example |
|---|---|
| Batch ID | `IMP-20260407-001` |
| Pipeline | `P2 — Accounts/Users` |
| Source | `CRON` / `CLI` / `ADMIN_UI` / `CSV_UPLOAD` |
| Started | `2026-04-07 02:00:00 UTC` |
| Duration | `47s` |
| Total | `1,282` |
| ✅ Success | `1,247` |
| ⚠️ Warning | `12` |
| ❌ Error | `8` |
| ⏭ Skipped | `15` |
| Status | `COMPLETED` |

### 4.2 Per-row detail (`/import/:id`)

Click any batch to see its `ImportBatchDetail` rows:

- Row number from source
- Status (`SUCCESS` / `WARNING` / `ERROR` / `SKIPPED`)
- Raw row data (for debugging)
- Error message if failed
- Which entities were created/updated

### 4.3 Permissions

| Permission | Who has it | Can do |
|---|---|---|
| `import:read` | Admin, Back Office | View batches, view per-row detail |
| `import:execute` | Admin only | Trigger a sync via the UI button |

### 4.4 System parameters

The dashboard also surfaces:

- `SUS8_LAST_SYNC_TIME` — timestamp of last successful run
- `SUS8_SYNC_LOCK` — `true` while a sync is in progress
- `SUS8_SYNC_ENABLED` — global on/off flag

---

## 5. Error handling at a glance

| Failure type | Example | Action | Retry |
|---|---|---|---|
| **VALIDATION** | Missing email, bad date format | Skip row, log | No (data issue) |
| **CONFLICT** | Duplicate key, split identity | Configurable: skip / update / overwrite | No |
| **REFERENCE** | AccountGroup not found, orphan holding | Skip row, log error | Yes — once the prerequisite is created |
| **TRANSFORM** | Unknown enum value, number overflow | Skip field or row | No (mapping fix needed) |
| **EXTERNAL** | Onboarding API timeout | Mark row PENDING | Yes (next CRON) |
| **SYSTEM** | DB down, OOM | Abort batch, mark FAILED | Yes (next CRON) |

The principle: **per-record errors never sink the batch**. We continue, we log, the admin sees exactly what failed and why.

---

**Next**: Read [04-mapping.md](./04-mapping.md) for the field-by-field mapping summary.

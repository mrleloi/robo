# Phase 2 Design — Holdings & Target Allocations Export (Second Button)

> **Scope**: the second of the two export buttons the client asked for in `client-answer.txt`.
> **Date**: 2026-04-14
> **Status**: Design draft — needs client confirmation on the open questions in §6 before implementation.

---

## 1. Source of requirements

Verbatim from `client-answer.txt`:

> "For the holdings and target allocations report, will need the **portfolio ID, ISIN / product ID, Qty, Price, % allocation based on holdings, % target allocation (from portfolio template)**. This should include **cash holdings** too."

And from question 1:

> "1 button for portfolio level data (1 line per portfolio) and **1 for portfolio allocations/target allocations (number of rows dependent on holdings and target allocations)**."

So this report is **multi-row per portfolio**, includes **cash positions**, and merges **actual holdings** with **target weights**.

---

## 2. Required output columns

| # | Header | Source | Notes |
|---|---|---|---|
| 1 | Portfolio ID | `portfolios.id` | Repeated for every row of the portfolio. |
| 2 | ISIN / Product ID | `instruments.isin_code` (preferred) **or** `instruments.id` | Confirm with client which they want as the canonical key. For cash rows, use the currency code (e.g. `CASH-MYR`). |
| 3 | Quantity | `account_holdings.quantity` | For cash rows, leave blank or `1`. **Confirm with client.** |
| 4 | Price | `account_holdings.b_last_done_price` (base currency) | Latest price in base currency. For cash rows, blank or `1`. |
| 5 | % Allocation (actual) | `holding_value / total_portfolio_value` | `holding_value = account_holdings.b_value` (or `quantity * price` if `b_value` is null). Total includes cash. |
| 6 | % Target Allocation | `portfolio_details.weightage` joined by `instrument_id` | If the holding has no matching target row, leave 0%. If a target row has no matching holding, still emit the row with 0% actual. |

Optional (for usability — confirm with client):

- Instrument name (`instruments.name`)
- Asset class (`portfolio_details.asset_class` or `instruments.asset_class`)
- Currency (`account_holdings.f_currency`)
- Holding value (base) — `account_holdings.b_value`

---

## 3. Data model — what we have and what's missing

### What exists today (verified in `ms-robo-admin/src/infrastructure/persistence/entities/`)

| Concept | Entity | File |
|---|---|---|
| Portfolio | `PortfolioEntity` | `entities/portfolio/portfolio.entity.ts` |
| Target allocations | `PortfolioDetailEntity` (`portfolio_details.weightage`, `instrument_id`) | `entities/portfolio/portfolio-detail.entity.ts` |
| Account positions | `AccountHoldingEntity` (`quantity`, `b_value`, `b_last_done_price`) | `entities/holdings/account-holding.entity.ts` |
| Cash balances | `AccountBalanceEntity` (`f_currency`, `f_amount`, `b_amount`) | `entities/holdings/account-balance.entity.ts` |
| Instrument | `InstrumentEntity` | `entities/instrument/instrument.entity.ts` |
| User → Client | `ClientEntity.userId` | `entities/account/client.entity.ts` |
| Client → Account | `ClientAccountEntity` (M:N) | `entities/account/client-account.entity.ts` |

### Missing: portfolio → account link (cross-checked against `tasks/feat/02_datalake_modify/` + `documents/`)

`PortfolioEntity` is associated with a **user** (`portfolio.user_id`), not an **account**. Holdings and balances are stored against `account_id`. To compute "holdings of portfolio X" we have to traverse:

```
portfolio.user_id
  → clients.user_id  (ClientEntity)
    → client_accounts.client_id
      → accounts
        → account_holdings (positions)
        → account_balances (cash)
```

**There is a documented–vs–implemented drift here that the source code alone doesn't reveal.** Cross-references:

| Source | What it says | Reality in code |
|---|---|---|
| `documents/handover_extracted.txt:1080` (original UTrade Robo spec) | `Account ──< Portfolio` — i.e. portfolio belongs to an account | ❌ Not in the current schema; `portfolios` table has **no `account_id`** column. |
| `documents/02-spec-ms-robo-admin.md` + `07-business-logic-qa.md` | Originally carried the same claim (post-generated from spec, not from code). **Now corrected** to reflect the actual `User ──< Portfolio` with `is_primary` flag. | ✅ Docs updated 2026-04-14. |
| Initial migration `1764699128757-migration.ts:80` | Original `portfolios` columns: `id, name, description, company_id, agent_id, risk_level` | ✅ No `account_id` ever existed. |
| Migration `1773047833410-AddUserIdStatusIsPrimaryToPortfolio.ts` | Added `user_id`, `status`, `is_primary` to `portfolios` (mid-life migration) | ✅ This is the only user/owner link in code today. |
| `tasks/feat/02_datalake_modify/01-approach.md:56` | *"Synced users have no portfolio/account context"* — i.e. the datalake sync produces accounts + holdings but does **not** wire them to any portfolio | ✅ Confirms there is no automatic portfolio↔account link populated by sync. |
| `core/domain/portfolio-request/errors/portfolio-request.errors.ts:109` | *"Portfolio '{id}' is not the **primary portfolio**. Only the primary portfolio can be changed."* | ✅ Confirms a user can have **multiple portfolios** (only one is `isPrimary = true`). |
| `tasks/feat/02_datalake_modify/04-DB-schema-mapping.md` §3.2 | Holdings unique key = `(tradeSource, accountId, lastBizDate, instrumentId)` — purely account-scoped, not portfolio-scoped | ✅ Reinforces that holdings live at the account layer. |

**Synthesis**: the *intended* model (from the handover spec) is `Account → Portfolio`, but the code actually has `User → Portfolio` with `is_primary`, and **no schema link** between a portfolio and the accounts whose holdings should back it. This is a real architectural drift, not a documentation gap on our side. The second-button report cannot be implemented without a decision on how to bridge that drift.

**Open question (Q1)** — must be answered by the client / domain owner before SQL is written. Options ranked by implementation cost:

- **(a) Primary-portfolio-only report (cheapest, no schema change).**
  Restrict the report to `portfolios WHERE is_primary = true`. Holdings = the union of `account_holdings` for every account belonging to the portfolio's user (via `clients → client_accounts → accounts`). Target allocations = `portfolio_details` for the same primary portfolio. This is consistent with the existing rule that "only the primary portfolio can be changed" — implies the primary portfolio is the canonical strategy the user's accounts are executing. **Recommended for v1**, with a note in the export header that non-primary portfolios are excluded.

- **(b) Per-portfolio attribution via new join table (correct long-term, schema change).**
  Introduce `portfolio_accounts (portfolio_id, account_id, weight)` in `ms-robo-admin` (the schema owner per workspace `CLAUDE.md`), backfill it for existing data, then attribute holdings per portfolio using that table. Adds ~2 days of migration + backfill + sync to `ms-robo-web`. Justified only if the business actually runs **multiple concurrent strategies per user across separate accounts**.

- **(c) "Portfolio = model template" interpretation (no schema change, different semantics).**
  Treat the portfolio as a pure model definition. The "actual holdings" column becomes "the user's holdings, regardless of which portfolio they belong to" and the report just shows them next to each portfolio's target weights. This is essentially (a) without the `is_primary` filter — every portfolio of the same user gets the same `actual %` columns. Honest but probably confusing for the client.

**Recommendation for the client-reply**: present option (a) as the proposed approach, list option (b) as the alternative if multi-portfolio attribution is genuinely needed, and ask which one matches their business reality.

---

## 4. Proposed architecture (mirrors phase 1)

Same pattern as phase 1 — Clean Architecture + CQRS + Worker Thread for XLSX:

```
PortfolioController.exportAllocations(res)            // GET /v1/portfolios/export-allocations
  └─> QueryBus.execute(new ExportAllocationsQuery())
       └─> ExportAllocationsHandler.execute()
            ├─> AllocationReportPort.findAllForExport()         // returns AllocationRow[]
            │    └─> AllocationReportRepository.findAllForExport()
            │         └─> One SQL with UNION ALL of holdings + cash, joined to portfolio_details
            ├─> spawn xlsx-builder.worker.ts (allocation variant)
            └─> return { buffer, filename }
  <─ res streams binary
```

### New files

```
ms-robo-admin/
├─ src/core/application/portfolio/queries/export-allocations/
│  ├─ export-allocations.query.ts
│  ├─ export-allocations.handler.ts
│  ├─ export-allocations.result.ts
│  └─ allocations-xlsx.worker.ts
├─ src/core/application/portfolio-request/ports/portfolio.port.ts        # add findAllForAllocationExport(): AllocationExportRow[]
├─ src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts   # add impl
└─ src/presentation/http/portfolio/controllers/portfolio.controller.ts   # add GET /export-allocations route
```

### Frontend changes (mfe-robo-admin)

```
src/features/portfolio-management/
├─ apis/user-portfolios.ts           # add exportAllocations()
├─ hooks/useUserPortfolios.ts        # add useExportPortfolioAllocations()
└─ pages/UserPortfolioListPage.tsx   # second button next to existing Export
```

Both buttons sit in the same `PageHeader actions` slot, both gated by `reports:export` (plus the System-Admin block from `verification-phase1.md` §4).

---

## 5. Repository SQL — sketch (assumes Q1 = option (a), primary-portfolio-only)

If Q1 resolves to option (a), every block below adds `AND p.is_primary = true` to the portfolio scan. If Q1 resolves to (c), drop that clause. Option (b) requires re-writing the joins to pivot through `portfolio_accounts` and is out of scope for this sketch.

Pseudo-SQL — one statement, three `UNION ALL` legs:

```sql
-- 5.1  Holdings rows
SELECT
  p.id                         AS portfolio_id,
  i.isin_code                  AS product_id,
  h.quantity                   AS qty,
  h.b_last_done_price          AS price,
  h.b_value                    AS holding_value,
  pd.weightage                 AS target_pct,
  'holding'                    AS row_type
FROM portfolios p
JOIN clients c                 ON c.user_id = p.user_id
JOIN client_accounts ca        ON ca.client_id = c.id
JOIN account_holdings h        ON h.account_id = ca.account_id
JOIN instruments i             ON i.id = h.instrument_id
LEFT JOIN portfolio_details pd ON pd.portfolio_id = p.id
                              AND pd.instrument_id = h.instrument_id
WHERE p.deleted_at IS NULL
  AND p.is_primary = true        -- drop if Q1 = (c)

UNION ALL

-- 5.2  Cash rows (one row per currency per portfolio)
SELECT
  p.id                         AS portfolio_id,
  CONCAT('CASH-', b.f_currency) AS product_id,
  NULL                         AS qty,
  NULL                         AS price,
  b.b_amount                   AS holding_value,
  NULL                         AS target_pct,
  'cash'                       AS row_type
FROM portfolios p
JOIN clients c                 ON c.user_id = p.user_id
JOIN client_accounts ca        ON ca.client_id = c.id
JOIN account_balances b        ON b.account_id = ca.account_id
WHERE p.deleted_at IS NULL
  AND p.is_primary = true        -- drop if Q1 = (c)

UNION ALL

-- 5.3  Target rows with no matching holding (so the export still shows them at 0% actual)
SELECT
  p.id                         AS portfolio_id,
  i.isin_code                  AS product_id,
  0                            AS qty,
  NULL                         AS price,
  0                            AS holding_value,
  pd.weightage                 AS target_pct,
  'target_only'                AS row_type
FROM portfolios p
JOIN portfolio_details pd      ON pd.portfolio_id = p.id
JOIN instruments i             ON i.id = pd.instrument_id
LEFT JOIN clients c            ON c.user_id = p.user_id
LEFT JOIN client_accounts ca   ON ca.client_id = c.id
LEFT JOIN account_holdings h   ON h.account_id = ca.account_id AND h.instrument_id = pd.instrument_id
WHERE p.deleted_at IS NULL
  AND p.is_primary = true        -- drop if Q1 = (c)
  AND h.id IS NULL;
```

**Heads-up — joint-holder duplication risk**: per `tasks/feat/02_datalake_modify/04-DB-schema-mapping.md` §2.5, joint accounts produce **multiple `client_accounts` rows for the same `account_id`**. The joins above will multiply each holding row by the number of holders if the user is a joint holder on an account. Mitigation: add `AND ca.priority = 1` (primary holder only) or pivot through `accounts` directly via the user's primary client. Confirm in code review.

Then in code (TypeScript):

```ts
// Compute % allocation per portfolio in one pass after fetch
const totals = new Map<string, Decimal>();
for (const r of rows) totals.set(r.portfolioId, (totals.get(r.portfolioId) ?? new Decimal(0)).plus(r.holdingValue ?? 0));
for (const r of rows) r.allocationPct = totals.get(r.portfolioId)!.isZero()
  ? new Decimal(0)
  : new Decimal(r.holdingValue ?? 0).div(totals.get(r.portfolioId)!).times(100);
```

Performance notes:

- Indexes already exist on `idx_acc_holding_account`, `idx_acc_balance_account`, `idx_portfolio_user`, `idx_clnt_acc_client`, `idx_clnt_acc_account`. The query plan should be fine for a few thousand portfolios.
- For larger datasets, consider chunking by portfolio (e.g. 500 portfolios at a time) and streaming rows into the Worker.
- Apply the `MAX_EXPORT_ROWS` cap that phase 1 promised but didn't enforce — for this report, count rows post-union and reject if above cap.

---

## 6. Open questions for the client (block implementation)

| # | Question | Why we need it |
|---|---|---|
| Q1 | One user = one portfolio, or many? If many, how do we know which accounts back which portfolio? | Determines whether we need a schema change (`portfolio_accounts` table) before this report can be correct. |
| Q2 | "ISIN / product ID" — is it `instruments.isin_code` or `instruments.id`? | Both exist; pick the canonical key. |
| Q3 | For cash rows, what should "Qty" and "Price" show? Blank, `1`, or the cash amount itself? | Affects worker formatting. |
| Q4 | "% target allocation" — should target rows with **no matching holding** still appear (showing 0% actual / x% target)? Recommended: yes. | Determines whether we keep §5.3 in the SQL. |
| Q5 | "Outstanding Balance" (from client answer §3) — define precisely. Settled cash? Pending requests? | Needed for **phase 1 follow-up** column, not strictly this report. Worth asking together. |
| Q6 | Same access rule as phase 1 (Back Office / Portfolio Manager only, no System Admin)? | Reuse the same permission code or split into `reports:export-allocations`? |
| Q7 | Same "no filter" rule, or should the screen filters apply here too? | Phase 1 was "no filter"; confirm. |

---

## 7. Effort estimate

Assuming Q1 resolves to **(a) one user = one portfolio** (no schema change):

| Task | Time |
|---|---|
| Backend: port + repo + handler + worker + controller route | ~1 day |
| Backend: tests (unit + e2e) | ~0.5 day |
| Frontend: api + hook + button + tests | ~0.5 day |
| Manual QA against seeded data | ~0.5 day |
| **Total** | **~2.5 days** |

If Q1 resolves to **(b) multi-portfolio per user**: add ~2 days for migration + entity + repo plumbing + back-fill plan, owned by `ms-robo-admin` per the schema-ownership rule in workspace `CLAUDE.md`.

---

## 8. Dependencies on phase-1 fixes

This phase 2 work assumes the phase-1 issues called out in `verification-phase1.md` are also addressed:

1. The "Assigned User → client ID" fix introduces the `clients` join we'll reuse here.
2. Portfolio Valuation / Cash Valuation aggregation is the same join we use here — implement once in the repo as a shared helper.
3. The System-Admin access fix should be applied to **both** export endpoints together.

Recommend bundling phase 1 fixes + phase 2 build into one sprint so the joins / permission rules are written once.

---

## 9. Out of scope (defer)

- Per-portfolio CSV download from a row-level button (client only asked for the bulk report).
- Async job + email delivery for very large exports.
- Historical snapshots (point-in-time allocations) — current report is "as-of-now".
- FX-currency view (the report uses base currency only).

---

## 10. Confidence assessment & recommended implementation plan

Strategy (per user direction): implement what we are ≥80% confident on without round-tripping to the client. Hold back only pieces that are genuinely ambiguous, so the rest of the report still ships.

### 10.1 Decision matrix — each §6 open question, resolved

| # | Question | Confidence in chosen answer | Decision |
|---|---|:-:|---|
| Q1 | Portfolio ↔ account rule | **80%** | **Implement option (a): `WHERE p.is_primary = true`.** Aligns with the codebase's own rule ("only the primary portfolio can be changed" — `portfolio-request.errors.ts:109`). Non-primary portfolios are simply excluded from this report. Surface this behaviour in the export header sheet and in the client verification note (C1 below). |
| Q2 | ISIN vs `instrument.id` as "Product ID" | **85%** | **Use `COALESCE(instrument.isin_code, instrument.id)`.** Client wrote *"ISIN / product ID"* — the `/` implies either is acceptable. ISIN is the external-facing canonical key; fall back to `instrument.id` when ISIN is null (it is nullable in the entity). |
| Q3 | Cash row Qty / Price | **80%** | **Leave both blank.** Quantity and unit price don't apply to cash. The row's `Holding Value` column carries the amount. Simpler and matches how most brokerage statements present cash lines. |
| Q4 | Target rows with no matching holding | **85%** | **Include them** with `Qty = 0`, `Price = blank`, `% Allocation = 0`, `% Target = weightage`. Client explicitly asked for *"% target allocation (from portfolio template)"* — those target rows have to appear even if there's no actual position. |
| Q5 | "Outstanding Balance" definition | **30%** | **Skip the concept entirely for this report.** It was asked for phase 1, not phase 2 — `client-answer.txt` note only lists `portfolio ID, ISIN / product ID, Qty, Price, % allocation, % target allocation`. No outstanding-balance column here. |
| Q6 | Same permission code? | **90%** | **Reuse `reports:export`.** No business reason to split; same role list applies. Same System-Admin deny rule from phase 1 applies here too. |
| Q7 | Same "no filter" rule? | **90%** | **No filter.** Consistent with button 1 and with the client's answer §4. |

### 10.2 Shipped column list (v1)

| # | Header | Source | Format |
|---|---|---|---|
| 1 | Portfolio ID | `portfolios.id` | string |
| 2 | Client ID | `clients.id` via `clients.user_id = portfolios.user_id` | string (e.g. `CLI-00000001`) — included so the report is usable without cross-referencing button 1 |
| 3 | Product ID | `COALESCE(instruments.isin_code, instruments.id)` for holdings/target rows; `'CASH-' \|\| b.f_currency` for cash rows | string |
| 4 | Instrument Name | `instruments.name` | string (nice-to-have; trivial cost) |
| 5 | Qty | `account_holdings.quantity` (blank for cash / target-only) | decimal |
| 6 | Price | `account_holdings.b_last_done_price` (blank for cash / target-only) | decimal, base ccy |
| 7 | Holding Value | `account_holdings.b_value` (holdings) / `account_balances.b_amount` (cash) / 0 (target-only) | decimal, base ccy |
| 8 | % Allocation (Actual) | `Holding Value / SUM(Holding Value over portfolio) * 100` | 2dp |
| 9 | % Target Allocation | `portfolio_details.weightage` joined on `instrument_id`; blank for cash rows | 2dp |
| 10 | Row Type | `'holding'` / `'cash'` / `'target_only'` | string — helps the client sort/filter in Excel |

Sheet name: `Holdings & Targets`. One sheet, all portfolios concatenated, sorted by Portfolio ID then Row Type.

### 10.3 Items to show the client for verification (post-ship)

**C1 — Only primary portfolios are included.** Non-primary portfolios are silently skipped. Suggested message:
> "This report covers only each user's **primary** portfolio (the one the system lets them change via portfolio-requests). Non-primary portfolios are excluded because the current schema doesn't track which accounts back which portfolio. If you need non-primary portfolios too, we'll need to add a `portfolio_accounts` table (~2 days)."

**C2 — Joint accounts.** Deduplicated to primary holder only (`client_accounts.priority = 1`) to avoid double-counting positions across joint-holder rows. Confirm this matches their convention.

**C3 — Cash row format.** `Product ID = "CASH-USD"` / `"CASH-SGD"` etc.; Qty and Price blank; Holding Value = the cash amount. Ask if they'd prefer a separate sheet for cash.

**C4 — ISIN fallback.** If an instrument has no ISIN (e.g. local funds), we show the internal `instrument.id`. Ask if they want us to distinguish these visually (suffix, column flag).

**C5 — Base currency only.** `b_value` and `b_amount` are already normalised to the account's base currency by FNZ/SUS8. No FX conversion in the report.

### 10.4 Hard questions that must block (parking lot — none)

None — all seven open questions have a reasonable default with ≥80% confidence. If any assumption is wrong, the fix is one SQL tweak, not a redesign.

### 10.5 Overall confidence for Button 2 implementation

**~80%.** The biggest risk is Q1 — if the client's mental model is option (b) (per-portfolio account attribution), we'll need the schema change and re-work. But presenting v1 with the "primary only" caveat front-and-centre gives the client a cheap decision point.

Expected effort: ~2 days backend (port + repo + handler + worker + controller + tests) + 0.5 day frontend (second button, API, hook, tests) + 0.5 day manual QA = **3 days**.

### 10.6 Combined plan — Buttons 1 + 2 together

Recommendation: **bundle the phase-1 fixes with phase-2 build in one sprint.** Reasons:
- The `portfolio.user_id → clients.user_id → client_accounts → accounts` join is written **once** in a shared repo helper and used by both reports.
- The System-Admin deny rule needs to apply to **both** export endpoints.
- The "joint holder priority = 1" convention is set once.
- Tests for both endpoints share fixtures.

Total effort if bundled: **~4 days** (not 5) + ~1 day buffer for client verification cycles on C1–C5 = **~5 working days**.

# Phase 1 Verification — Portfolio Level Data Export

> **Purpose**: Verify the implemented "Export" button (portfolio level data) against the client's actual answers in `client-answer.txt`.
> **Date**: 2026-04-14
> **Backend commit**: `47f39e2 chore(api): add api to export all portfolio` (ms-robo-admin, branch `dev_daniel`)
> **Frontend commit**: `fcae347 chore(export-button): create export button to get all portfolio` (mfe-robo-admin, branch `dev_daniel`)

---

## 1. What was implemented

### Backend — `ms-robo-admin`

| Layer | File | Notes |
|---|---|---|
| Route | `src/presentation/http/portfolio/controllers/portfolio.controller.ts:165` | `GET /v1/portfolios/export` (no `:id`) |
| Guard | same | `@UseGuards(PermissionGuard)` + `@RequirePermission(Permissions.REPORTS_EXPORT)` (`reports:export`) |
| Query | `src/core/application/portfolio/queries/export-portfolios/export-portfolios.query.ts` | empty payload (no filters) |
| Handler | `…/export-portfolios.handler.ts` | calls `findAllForExport()`, builds XLSX in a Worker Thread |
| Worker | `…/xlsx-builder.worker.ts` | ExcelJS off the main thread |
| Repository | `src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts:352` | left-joins `users`, returns 6 fields |
| Permission seed | `src/infrastructure/persistence/seeds/authorization/authorization-seed.data.ts:244` | adds `reports:export` to **Staff** (already present on Back Office User; System Administrator inherits via `*:*`) |

### Frontend — `mfe-robo-admin`

| Layer | File | Notes |
|---|---|---|
| API | `src/features/portfolio-management/apis/user-portfolios.ts:40` | `exportAll()` → `GET /v1/portfolios/export` (`responseType: 'blob'`) |
| Hook | `src/features/portfolio-management/hooks/useUserPortfolios.ts:91` | `useExportUserPortfolios` mutation, parses `Content-Disposition`, triggers browser download |
| UI | `src/features/portfolio-management/pages/UserPortfolioListPage.tsx:108` | Download button in `PageHeader` `actions`, gated by `<PermissionGate permission="reports:export">` |

### XLSX columns produced

| # | Header | Source |
|---|---|---|
| 1 | Portfolio ID | `portfolio.id` |
| 2 | Assigned User | `CONCAT(users.firstName, ' ', users.lastName)` |
| 3 | Status | `portfolio.status`, capitalised |
| 4 | Primary | `portfolio.isPrimary` → `Yes`/`No` |
| 5 | Risk Level | `portfolio.riskLevel` |
| 6 | Created Date | `portfolio.createdAt` (`YYYY-MM-DD`) |

---

## 2. Conformance to `client-answer.txt`

The client's reply (after we sent `client-reply.md`) was **not the same as our recommendation** — they extended the column list and tightened access. Cross-checking each line:

| Client answer | Implementation status |
|---|---|
| **(1)** "2 buttons — 1 for portfolio level data, 1 for portfolio allocations/target allocations. Priority is portfolio level data first." | ✅ First button delivered. Second button not started — see `phase2-design-allocations.md`. |
| **(2)** "Yes to Excel" | ✅ `.xlsx` via ExcelJS in a Worker Thread. |
| **(3)** Portfolio Data needs: **Portfolio ID, Portfolio assigned, Portfolio Valuation, Cash Valuation, Outstanding Balance**. *"Risk Level should be the result of the Risk Profile Questionnaire. User Assigned should be the client ID."* | ❌ **Significant gap** — see §3. |
| **(4)** "No filter applied." | ✅ Endpoint takes no filters and returns all portfolios. (Implementation went further than asked: it also drops the front-end filters silently. Acceptable, but worth confirming with the client that they really don't want filters even when looking at a filtered list on screen.) |
| **(5)** "No — Backoffice, Portfolio Manager only. System Admin should not be able to export." | ❌ **Not respected** — see §4. |
| **Note** "For the holdings and target allocations report, will need the portfolio ID, ISIN / product ID, Qty, Price, % allocation based on holdings, % target allocation (from portfolio template). This should include cash holdings too." | ⏳ Phase 2 — see `phase2-design-allocations.md`. |

---

## 3. Column gaps (client answer §3)

The implementation shipped the **6 columns from our pre-confirmation `client-reply.md`**, not the columns the client actually requested. Specifically:

| Client requested | Status | Issue |
|---|---|---|
| Portfolio ID | ✅ shipped | OK |
| Portfolio assigned | ⚠ shipped as "first name + last name" | Client said *"User Assigned should be the **client ID**"* — this should be `clients.id` (e.g. `CLI-…`), not the user's display name. The current join is `users` not `clients`. |
| Portfolio Valuation | ❌ missing | Sum of `account_holdings.b_value` across the portfolio's accounts (in base currency). No accessor exists yet. |
| Cash Valuation | ❌ missing | Sum of `account_balances.b_amount` for the portfolio's accounts. |
| Outstanding Balance | ❌ missing | Need definition from the client — best candidates are: (a) Portfolio Valuation + Cash Valuation, or (b) net unsettled / pending request value. **Action**: ask the client to confirm. |
| Risk Level (from Questionnaire) | ⚠ uses `portfolio.riskLevel` | Value is correct in the happy path (it traces back to `SubmitQuestionnaireHandler` / `UpdateClientRiskProfileHandler`), but `UpdatePortfolioCommand` still allows raw overrides — the design doc calls this the "Path 3 loophole" and defers it. Worth flagging to the client that the value is the *current* portfolio risk level, not necessarily the latest questionnaire submission. |
| Status, Primary, Created Date | ⚠ shipped, not asked | Not requested by the client. Probably harmless, but consider removing them so the export matches the spec one-to-one. |

**Recommendation**: open a fix ticket to:
1. Replace "Assigned User" string with `client.id` (join via `clients.user_id = portfolio.user_id`, or via the user's primary client). Optionally keep the human name as a second column.
2. Add columns: Portfolio Valuation, Cash Valuation, Outstanding Balance.
3. Drop Status / Primary / Created Date unless the client confirms they want them.
4. Re-confirm with the client what "Outstanding Balance" means.

---

## 4. Access control gap (client answer §5)

Client: *"Backoffice, Portfolio Manager only. System Admin should not be able to export."*

Current `reports:export` grants in `authorization-seed.data.ts`:

| Role | `reports:export`? | Matches client intent? |
|---|---|---|
| `back-office-user` (Back Office / Portfolio Manager) | ✅ (line 290) | ✅ correct |
| `staff` | ✅ (line 244, added in this commit) | ⚠ Client did not list "Staff" — confirm with client whether internal Staff should be allowed. |
| `system-administrator` | ✅ via `perm('*:*', 'global')` (line 307) | ❌ **Violates client requirement.** |
| `trading-representative` | ❌ | ✅ correct |

The wildcard `*:*` makes any new permission automatically available to System Admin. To genuinely block System Admin from `reports:export`, two options:

- **Option A (cleanest)**: add an explicit deny check in `PermissionGuard` for the `reports:export` code when the user has the `system-administrator` role. Surgical, reversible.
- **Option B**: stop using `*:*` and enumerate System Admin permissions explicitly. Larger blast radius, touches every domain. Not recommended for this fix.

Either way the **frontend** also needs updating: `<PermissionGate permission="reports:export">` will currently render the button for System Admin (because their permissions resolve `*:*`). The gate needs to additionally check the role.

**Recommendation**: pick Option A and mirror the rule on the FE — gate the button by `permission="reports:export" && role !== 'system-administrator'`.

---

## 5. Other observations

- **Stale design doc**: `ms-robo-admin/tasks/phase1/00-export-xlsx.md` §3.1 documents the route as `GET /v1/portfolios/:id/export` (single portfolio), but the shipped controller exposes `GET /v1/portfolios/export` (all portfolios). The doc should be updated so future readers don't mis-trust it.
- **Filter behaviour**: client said "No filter applied" — implementation honours this by ignoring all query params. Worth a one-line confirmation from the client that they don't want filters even when the screen is filtered.
- **No `MAX_EXPORT_ROWS` enforcement**: Q4 in the design doc agreed on `MAX_EXPORT_ROWS = 10000`, but `findAllForExport()` has no `LIMIT` and the handler doesn't check `rows.length`. Either implement the cap or remove the doc claim.
- **Permission seed re-run**: `bun run seed:run` must be executed against any environment where Staff should gain `reports:export`. Confirm this was done on UAT / wherever the client will test.

---

## 6. Approach review — agent settings + `tasks/` folders

Both repos added `.claude/`, `.agents/skills/`, a top-level `CLAUDE.md`, and a `tasks/phase1/` folder during this work. Quick read:

- **`ms-robo-admin/tasks/phase1/`** — 8 numbered files (00 design + 01–07 sub-tasks). Cleanly split: types/ports → repository → worker → handler → controller → tests → permissions/docs. Mirrors Clean Architecture layering and matches the project's CQRS conventions in `CLAUDE.md`. **Approach is sound.**
- **`mfe-robo-admin/tasks/phase1/`** — 6 files following the same pattern (00 design + 01 api → 02 hook → 03 ui → 04 tests → 05 gates). Matches the `features/<name>/{apis,hooks,components,pages,types}` shape required by the workspace `CLAUDE.md`. **Approach is sound.**
- **Agent skills** (`master-plan`, `fetching-swagger-docs`) and the `mandate-read-before-act.sh` SessionStart hook in `ms-robo-admin/.claude/`: not reviewed in depth, but they don't appear to gate or alter the runtime — they're development-time scaffolding.
- **Caveat**: the design docs were written from `client-reply.md` (our pre-confirmation suggestion) **before** the client actually answered. The phase-1 plan therefore "froze" the wrong column list. The process gap is that no step revisited the design after `client-answer.txt` arrived. For phase 2 we should explicitly re-baseline against `client-answer.txt` *first*, then write the design. (This is what `phase2-design-allocations.md` does.)

---

## 7. Summary

- ✅ Mechanics (route, worker, XLSX, FE button, download) are implemented cleanly and follow repo conventions.
- ❌ Column set does not match `client-answer.txt` — must add Portfolio/Cash valuations and switch "Assigned User" to client ID.
- ❌ Access-control rule for System Admin is not honoured (wildcard permission bypasses the intent).
- ⚠ Backend design doc references a `:id` route that doesn't exist; max-row cap is documented but not enforced.
- ➡ Action items: see fix lists in §3 and §4; phase 2 design lives in `phase2-design-allocations.md`.

---

## 8. Confidence assessment & recommended implementation plan

Strategy (per user direction): implement fixes we are ≥80% confident on without further Q&A; hold back only the columns we genuinely don't understand, so the rest of the report still ships.

### 8.1 Fix-item confidence

| # | Change | Confidence | Decision |
|---|---|:-:|---|
| 1 | Replace `firstName + lastName` with `clients.id` (e.g. `CLI-00000001`). Join `clients.user_id = portfolio.user_id`. `clients.id` prefix verified via `src/core/domain/shared/entity-types.ts:81`. Null-safe: fall back to empty string if user has no client row. | **95%** | **Implement.** |
| 2 | Add **Portfolio Valuation** column = `SUM(account_holdings.b_value)` across the user's accounts (joint-holder dedup: `client_accounts.priority = 1`). | **80%** | **Implement** with a caveat (see §8.3 C1). |
| 3 | Add **Cash Valuation** column = `SUM(account_balances.b_amount)` across the user's accounts, same join. | **80%** | **Implement** with caveat C1. |
| 4 | Add **Outstanding Balance** column. | **30%** | **Skip.** No field/concept in the schema maps obviously — `grep -ri outstanding src/infrastructure/persistence/entities` returned no hits, no `pending_balance` or `unsettled` either. Leave the column out of v1 and ask the client what they mean (see §8.3 Q-A). |
| 5 | **Keep** Status / Primary / Created Date columns. Client said *"We **also** need"* — "also" implies add, not replace. | **85%** | **Keep as-is.** |
| 6 | Keep `portfolio.riskLevel` as the Risk Level source. "Path 3 loophole" (`UpdatePortfolioCommand` can overwrite) is a future fix, not a blocker. | **90%** | **No change.** |
| 7 | Block `system-administrator` from `reports:export` — Option A: add explicit deny in `PermissionGuard` when role is `system-administrator` AND permission code is `reports:export`. Mirror on FE: extend `<PermissionGate>` or pass role check. | **95%** | **Implement.** |
| 8 | Enforce `MAX_EXPORT_ROWS = 10000` cap in `ExportPortfoliosHandler` — throw `ExportLimitExceededError` (file already exists at `core/domain/portfolio/errors/export-limit-exceeded.error.ts`) if `rows.length > 10000`. | **90%** | **Implement.** |
| 9 | Filter behaviour: keep "no filter" (matches client's answer). | **95%** | **No change.** |
| 10 | Update stale design doc `ms-robo-admin/tasks/phase1/00-export-xlsx.md` to reflect the actual route `GET /v1/portfolios/export`. | **100%** | **Implement (doc-only).** |

### 8.2 Shipped column list (v1 — after fixes)

| # | Header | Source | Notes |
|---|---|---|---|
| 1 | Portfolio ID | `portfolio.id` | unchanged |
| 2 | Client ID | `clients.id` via `clients.user_id = portfolio.user_id` | renamed + reshaped |
| 3 | Portfolio Valuation | `SUM(account_holdings.b_value)` per user accounts | NEW — base currency, see C1 |
| 4 | Cash Valuation | `SUM(account_balances.b_amount)` per user accounts | NEW — base currency, see C1 |
| 5 | Risk Level | `portfolio.riskLevel` | unchanged |
| 6 | Status | `portfolio.status`, capitalised | kept (client said "also") |
| 7 | Primary | `portfolio.isPrimary` → `Yes`/`No` | kept |
| 8 | Created Date | `portfolio.createdAt` (`YYYY-MM-DD`) | kept |

**Outstanding Balance** intentionally **omitted** from v1 — see §8.3 Q-A.

### 8.3 Items to show the client for verification (post-ship)

**C1 — Valuation behaviour on non-primary portfolios.** A user can have multiple portfolios but holdings live at the account layer (no `portfolio_accounts` link). Our implementation will show the **same Portfolio Valuation / Cash Valuation on every portfolio of the same user** (because they share the same accounts). Suggested message:
> "Two rows for the same user will show identical Portfolio/Cash Valuation — the dollars belong to the user's accounts, not to one specific portfolio. Is that what you want, or should only the primary portfolio show a value and the others blank?"

**C2 — Joint accounts.** If the user is a joint holder, we deduplicate by `client_accounts.priority = 1` so only the primary-holder view of each account is counted. Confirm this matches how they report valuations elsewhere.

**C3 — Base currency.** We sum `b_value` / `b_amount` (already normalised to the account's base currency by FNZ/SUS8). No FX conversion is done in the export. Mention this so they don't expect USD.

**C4 — Staff role still has `reports:export`.** The seed commit added it to both `staff` and `back-office-user`. Client only listed "Backoffice, Portfolio Manager". Ask whether Staff should keep the permission.

### 8.4 Hard questions that MUST block anything (parking lot — 1 only)

**Q-A — Define "Outstanding Balance".** No candidate exists in the schema. Possibilities:
- (a) Portfolio Valuation + Cash Valuation (total net position)
- (b) Pending funding-request amount (waiting for approval)
- (c) Pending withdraw-request amount
- (d) Unsettled trade value (we do not track this today)

Ship v1 without the column; add it in a follow-up once the client picks one.

### 8.5 Overall confidence for Button 1 implementation

**~88%.** 7 of 8 columns are high-confidence; the eighth (Outstanding Balance) is deferred cleanly. Access-control and row-cap fixes are mechanical. Expected effort: ~1 day backend + 0.5 day frontend + 0.5 day tests = **2 days**.

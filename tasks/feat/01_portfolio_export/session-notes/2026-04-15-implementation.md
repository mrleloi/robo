# Session: Portfolio Export Phase 2 Implementation — 2026-04-15

## Key Decisions

### D1: Button 1 handler simplified — valuations moved to SQL
- Old handler used N+1 `enrichWithValuations()` that batched userId lookups (AccountRepository → HoldingRepository → BalanceRepository)
- New handler delegates aggregation entirely to the SQL query in `findAllForExport()` via correlated subqueries on `account_holdings.b_value` and `account_balances.b_amount`
- Joint-holder dedup via `client_accounts.priority = 1`
- Result: handler is now ~70 lines instead of ~210

### D2: MAX_EXPORT_ROWS = 10000 enforced
- `ExportLimitExceededError` (already existed at `core/domain/portfolio/errors/export-limit-exceeded.error.ts`) thrown when `rows.length > 10000`
- Mapped to HTTP 400 in `DomainExceptionFilter`
- Applied to both Button 1 and Button 2 handlers

### D3: Button 2 uses 3-legged UNION ALL for allocation export
- Leg 1: Holdings rows — `account_holdings` joined to `instruments` + `portfolio_details` for target weight
- Leg 2: Cash rows — `account_balances` with `CONCAT('CASH-', f_currency)` as product ID
- Leg 3: Target-only rows — `portfolio_details` where no matching `account_holdings` exists (`LEFT JOIN ... WHERE h.id IS NULL`)
- Scope: `WHERE p.is_primary = true` only (per decision Q1 in phase2-design-allocations.md)

### D4: % Actual Allocation computed in handler, not SQL
- Handler groups rows by portfolioId, sums holdingValue per portfolio (excluding target_only rows)
- Each row's `actualPct = holdingValue / total * 100`
- target_only rows always get `actualPct = 0`

### D5: Access control uses @Roles(RoleEnum.BackOfficeUser)
- Commit `a2e7887` already applied `RolesGuard` + `@Roles(RoleEnum.BackOfficeUser)` to the export endpoint
- This blocks System Admin (satisfying client requirement §5) AND Staff
- Same guard pattern applied to the new `/export-allocations` route

### D6: HeroUI Button variant="bordered" does not exist
- Available variants: "danger", "primary", "danger-soft", "ghost", "outline", "secondary", "tertiary"
- Used `variant="outline"` for the second export button

### D7: "Portfolio Assigned" column was missing from Button 1
- Client explicitly asked for it: "We also need Portfolio assigned, Portfolio Valuation, Cash Valuation, Outstanding Balance"
- Source: `agents.name` via `LEFT JOIN agents a ON a.id = p.agent_id`
- Added as column #2 between Portfolio ID and Client ID
- Button 1 now has 9 columns (was 8)

### D8: instruments.isin not isin_code
- Raw SQL used `i.isin_code` but the actual DB column is `isin` (entity: `instrument.entity.ts:92-93`)
- When writing raw SQL against TypeORM entities, always verify column names against `@Column({ name: '...' })` decorator
- If no `name:` is specified, the DB column matches the TypeScript property name exactly

## Column Specifications (Final)

### Button 1 — Portfolio Export (9 columns)
1. Portfolio ID — `portfolios.id`
2. Portfolio Assigned — `agents.name` via `LEFT JOIN agents ON agents.id = portfolios.agent_id`
3. Client ID — `clients.id` (via `clients.user_id = portfolio.user_id`)
4. Portfolio Valuation — `SUM(account_holdings.b_value)`, format `#,##0.00`
5. Cash Valuation — `SUM(account_balances.b_amount)`, format `#,##0.00`
6. Risk Level — `portfolio.riskLevel`
7. Status — `portfolio.status`, capitalised
8. Primary — `portfolio.isPrimary` → Yes/No
9. Created Date — `portfolio.createdAt`, YYYY-MM-DD

### Button 2 — Allocations Export (10 columns)
1. Portfolio ID
2. Client ID
3. Product ID — `COALESCE(instruments.isin, instruments.id)` or `CASH-{currency}`
4. Instrument Name
5. Qty — blank for cash/target_only
6. Price — blank for cash/target_only
7. Holding Value — `#,##0.00`
8. % Allocation (Actual) — computed in handler, `0.00`
9. % Target Allocation — `portfolio_details.weightage`, `0.00`
10. Row Type — holding / cash / target_only

## Files Created (Backend ms-robo-admin)
- `src/core/application/portfolio/queries/export-allocations/export-allocations.query.ts`
- `src/core/application/portfolio/queries/export-allocations/export-allocations.handler.ts`
- `src/core/application/portfolio/queries/export-allocations/export-allocations.result.ts`
- `src/core/application/portfolio/queries/export-allocations/allocations-xlsx-builder.worker.ts`
- `src/core/application/portfolio/queries/export-allocations/index.ts`

## Files Modified (Backend ms-robo-admin)
- `export-portfolios.handler.ts` — Simplified, removed enrichWithValuations, added MAX_EXPORT_ROWS
- `xlsx-builder.worker.ts` — 9 columns (added Portfolio Assigned)
- `portfolio.port.ts` — New types + port method (WIP uncommitted)
- `portfolio.repository.ts` — Rewritten findAllForExport + new findAllForAllocationExport (WIP uncommitted)
- `portfolio.controller.ts` — Added /export-allocations route
- `portfolio.module.ts` — Registered ExportAllocationsHandler

## Files Modified (Frontend mfe-robo-admin)
- `user-portfolios.ts` — Added exportAllocations API
- `useUserPortfolios.ts` — Added useExportPortfolioAllocations hook + downloadBlob helper
- `UserPortfolioListPage.tsx` — Second button "Export Allocations"
- `UserPortfolioListPage.test.tsx` — Updated mocks + new test case
- `handlers.ts` — MSW handler for /export-allocations

## Outstanding Items
- WIP changes in ms-robo-admin (port.ts + repository.ts) not yet committed
- Outstanding Balance column deferred — client hasn't defined it
- client-reply-2.md not yet delivered to client
- E2E tests not written yet
- Staff role permission confirmation pending from client (C4)
- Button 2 cash rows: query is correct but depends on `account_balances` data existing in DB for primary portfolio users

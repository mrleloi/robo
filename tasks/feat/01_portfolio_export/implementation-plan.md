# Portfolio Export — Implementation Plan

> Combined plan for Button 1 (fix + extend portfolio-level data) and Button 2 (holdings & target allocations).
> **Targets**: `ms-robo-admin` (branch `dev_daniel`), `mfe-robo-admin` (branch `dev_daniel`).
> **Pre-reqs**: read `verification-phase1.md` §8 and `phase2-design-allocations.md` §10 first — they contain the confidence reasoning.
> **Estimated effort**: 5 working days (4 build + 1 buffer).
> **Order**: bottom-up so the database joins + permission guard are written once and reused.

---

## 0. Setup (0.25 day)

| # | Action | Repo |
|---|---|---|
| 0.1 | Create feature branch off `dev_daniel`: `feat/portfolio-export-phase2` | both |
| 0.2 | `bun install`, verify tests green | both |
| 0.3 | Drop `client-reply-2.md` on the client for Part A questions (Outstanding Balance + a few verifications). **Do not block on the reply** — proceed with Part B assumptions. | — |

---

## 1. Backend — `ms-robo-admin`

### 1.1 Shared helper: portfolio → accounts resolver (0.5 day)

Single query builder used by both export endpoints. Put it on the existing `PortfolioRelationalRepository`:

```ts
// Returns one row per (portfolio, account) pair — caller aggregates
private joinPortfolioAccounts(qb: SelectQueryBuilder<PortfolioEntity>) {
  return qb
    .leftJoin('clients',         'c',  'c.user_id = portfolio.user_id')
    .leftJoin('client_accounts', 'ca', 'ca.client_id = c.id AND ca.priority = 1')  // joint-holder dedup
    .leftJoin('accounts',        'a',  'a.id = ca.account_id');
}
```

**Files**:
- `src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts` — add private helper.

### 1.2 Button 1 — fix `findAllForExport` (0.5 day)

Replace the current 6-column row with the new 8-column row. Aggregate valuations in SQL.

```sql
-- pseudocode
SELECT
  portfolio.id                                                  AS portfolioId,
  c.id                                                          AS clientId,
  COALESCE(SUM(CASE WHEN h.b_value IS NOT NULL THEN h.b_value END), 0)  AS portfolioValuation,
  COALESCE(SUM(b.b_amount), 0)                                  AS cashValuation,
  portfolio.riskLevel                                           AS riskLevel,
  portfolio.status                                              AS status,
  portfolio.isPrimary                                           AS isPrimary,
  portfolio.createdAt                                           AS createdAt
FROM portfolios portfolio
LEFT JOIN clients c                 ON c.user_id = portfolio.user_id
LEFT JOIN client_accounts ca        ON ca.client_id = c.id AND ca.priority = 1
LEFT JOIN account_holdings h        ON h.account_id = ca.account_id
LEFT JOIN account_balances b        ON b.account_id = ca.account_id
WHERE portfolio.deleted_at IS NULL
  AND portfolio.created_by IS NOT NULL
GROUP BY portfolio.id, c.id
ORDER BY portfolio.created_at DESC;
```

**Files**:
- `src/core/application/portfolio-request/ports/portfolio.port.ts` — extend `PortfolioExportRow` type: add `clientId`, `portfolioValuation`, `cashValuation`. Remove `assignedUser` / `userId`.
- `src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts` — rewrite `findAllForExport`.
- `src/core/application/portfolio/queries/export-portfolios/xlsx-builder.worker.ts` — update column definitions to the 8-column list (header texts, widths, number formats for the two valuation columns).
- `src/core/application/portfolio/queries/export-portfolios/export-portfolios.handler.ts` — add row-count cap: throw `ExportLimitExceededError` if `rows.length > 10000` (domain error already exists at `src/core/domain/portfolio/errors/export-limit-exceeded.error.ts`).

**Column formats** (XLSX):
- Valuations: `#,##0.00` numeric format.
- Status: capitalised.
- Primary: `Yes` / `No`.
- Created Date: `YYYY-MM-DD`.

### 1.3 Button 2 — new export-allocations query (1 day)

New CQRS slice mirroring phase 1's layout.

**New files**:
```
src/core/application/portfolio/queries/export-allocations/
├── export-allocations.query.ts
├── export-allocations.handler.ts
├── export-allocations.result.ts
├── allocations-xlsx-builder.worker.ts
└── index.ts
```

**Port extension** — `PortfolioPort.findAllForAllocationExport(): Promise<AllocationExportRow[]>` with:
```ts
interface AllocationExportRow {
  portfolioId: string;
  clientId: string;
  productId: string;        // ISIN ?? instrument.id ?? 'CASH-XXX'
  instrumentName: string;
  qty: Decimal | null;
  price: Decimal | null;
  holdingValue: Decimal;    // b_value OR b_amount
  targetPct: Decimal | null;
  rowType: 'holding' | 'cash' | 'target_only';
}
```

**Repository impl** — three-legged UNION ALL from `phase2-design-allocations.md` §5 (now with `WHERE p.is_primary = true`, joint-holder dedup via `ca.priority = 1`, `COALESCE(i.isin_code, i.id)` for product id).

**Handler** — fetch rows, compute `% actual allocation` in code per portfolio (divide each row's `holdingValue` by the sum over that portfolio), spawn worker, return buffer. Same row-cap pattern as button 1.

**Worker** — 10-column XLSX on sheet `Holdings & Targets`, sorted by Portfolio ID then Row Type.

### 1.4 Controller route (0.25 day)

**Files**:
- `src/presentation/http/portfolio/controllers/portfolio.controller.ts` — add new route below the existing `/export`:

```ts
@Get('export-allocations')
@HttpCode(HttpStatus.OK)
@UseGuards(PermissionGuard, SystemAdminDenyGuard)
@RequirePermission(Permissions.REPORTS_EXPORT)
@ApiOperation({ summary: 'Export holdings & target allocations to XLSX' })
async exportAllocations(@Res() res: Response): Promise<void> { ... }
```

- `src/presentation/modules/portfolio.module.ts` — register `ExportAllocationsHandler` in `providers`.

### 1.5 Access-control fix — block System Admin on `reports:export` (0.5 day)

**New file**: `src/presentation/http/shared/guards/system-admin-deny.guard.ts`

```ts
@Injectable()
export class SystemAdminDenyGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const roles: string[] = req.user?.roles?.map((r: any) => r.name) ?? [];
    if (roles.includes('system-administrator')) {
      throw new ForbiddenException('System Administrator is not permitted to export.');
    }
    return true;
  }
}
```

Apply to **both** export routes (`/export` and `/export-allocations`) via `@UseGuards(PermissionGuard, SystemAdminDenyGuard)`.

**Why not remove `*:*` from system-admin**: broader blast radius across every domain; surgical deny is reversible.

### 1.6 Tests (0.5 day)

**Unit tests** (jest + SWC):
- `test/unit/core/application/portfolio/queries/export-portfolios/export-portfolios.handler.spec.ts` — update existing to the 8-column shape, add MAX_EXPORT_ROWS case.
- `test/unit/core/application/portfolio/queries/export-allocations/export-allocations.handler.spec.ts` — new file.
- `test/unit/presentation/http/shared/guards/system-admin-deny.guard.spec.ts` — new file.

**E2E tests** (spin up docker-compose.e2e.yaml):
- `test/e2e/portfolio/export.e2e-spec.ts` — extend existing to check: (i) System Admin gets 403, (ii) Back Office gets 200, (iii) column set.
- `test/e2e/portfolio/export-allocations.e2e-spec.ts` — new file: primary-only filter, cash rows, target-only rows, joint-holder dedup with a fixture that has a joint account.

### 1.7 Docs (0.1 day)

- Update `ms-robo-admin/tasks/phase1/00-export-xlsx.md` §3.1: correct route to `GET /v1/portfolios/export` (not `/:id/export`), and note the new column list.
- Add `ms-robo-admin/tasks/phase2/00-export-allocations.md` mirroring the phase-1 layout.

### 1.8 Permission seed (0.1 day)

Already good: `back-office-user` and `staff` have `reports:export`. No change to seed needed. (The System-Admin block is enforced at guard level, not seed level.)

**Open action**: the `staff` grant was added by commit `47f39e2` — phase 1 assumed that was correct; client verification on C4 in `client-reply-2.md` may reverse it.

---

## 2. Frontend — `mfe-robo-admin`

### 2.1 Button 1 — no API change needed, but FE needs the Staff/SysAdmin guard fix (0.25 day)

The endpoint URL and blob handling don't change. Only the permission gate does.

**File**: `src/features/portfolio-management/pages/UserPortfolioListPage.tsx`

```tsx
import { useAuthStore } from '@core/auth/store/useAuthStore';

const currentRole = useAuthStore((s) => s.user?.role);
const canExport = currentRole !== 'system-administrator';

<PermissionGate permission="reports:export">
  {canExport && (
    <Button onPress={() => exportMutation.mutate()} ... />
  )}
</PermissionGate>
```

(Or lift this into a reusable `<ExportGate>` if both buttons need it — recommended.)

### 2.2 Button 2 — add API + hook + UI (0.5 day)

**Files**:
- `src/features/portfolio-management/apis/user-portfolios.ts` — add:
  ```ts
  exportAllocations: (): Promise<AxiosResponse<Blob>> =>
    apiManager.getInstance().get<Blob>(`${BASE_URL}/export-allocations`, { responseType: 'blob' }),
  ```
- `src/features/portfolio-management/hooks/useUserPortfolios.ts` — add `useExportPortfolioAllocations()` mirroring `useExportUserPortfolios`.
- `src/features/portfolio-management/pages/UserPortfolioListPage.tsx` — second button in the header actions:
  ```tsx
  <Button onPress={() => allocationsMutation.mutate()} isDisabled={allocationsMutation.isPending}>
    <Download size={14} /> Export Allocations
  </Button>
  ```

### 2.3 Tests (0.25 day)

- `src/features/portfolio-management/apis/user-portfolios.test.ts` — add `exportAllocations` case.
- `src/features/portfolio-management/hooks/useUserPortfolios.test.tsx` — add `useExportPortfolioAllocations` case.
- `src/features/portfolio-management/pages/UserPortfolioListPage.test.tsx` — add: second button renders for Back Office, does NOT render for System Admin.
- MSW handler in `src/test/mocks/handlers.ts` — add `GET /v1/portfolios/export-allocations`.

---

## 3. Workspace docs (0.1 day)

- `tasks/feat/01_portfolio_export/README.md` — update "Status" line to "Phase 1 + 2 implemented, awaiting client reply on `client-reply-2.md`".
- `documents/` — already corrected in turn 3 of the session; no further changes.

---

## 4. Execution order (suggested)

```
Day 1  am: §0 setup + §1.1 shared helper + send client-reply-2.md
Day 1  pm: §1.2 Button 1 repo/worker/handler rewrite
Day 2  am: §1.3 Button 2 port + repository
Day 2  pm: §1.3 Button 2 handler + worker
Day 3  am: §1.4 controller + §1.5 System-Admin guard
Day 3  pm: §1.6 unit tests
Day 4  am: §1.6 E2E tests + §1.7 docs
Day 4  pm: §2 frontend (all)
Day 5  am: manual QA (both buttons, all roles, seeded data)
Day 5  pm: buffer / absorb client reply tweaks / PR review
```

Each day ends with `bun run lint`, `bun run test`, and a commit using conventional-commit format (no `Co-Authored-By:` trailer — commitlint blocks it).

---

## 5. Definition of Done

- [ ] Both `/export` and `/export-allocations` return 200 for Back Office, 403 for System Admin (integration test green).
- [ ] Button 1 XLSX has 8 columns matching §1.2; Button 2 XLSX has 10 columns matching §1.3.
- [ ] Joint-holder test fixture does not produce duplicate rows.
- [ ] `MAX_EXPORT_ROWS=10000` is enforced and throws a proper 400 with a user-friendly message.
- [ ] Front-end button is hidden for System Admin; visible for Back Office and (for now) Staff.
- [ ] `lint`, `typecheck`, `test`, `test:e2e` all green on both repos.
- [ ] `client-reply-2.md` delivered to the client.
- [ ] Git history: one PR per repo, linked to each other in the description.

---

## 6. Post-ship follow-ups (triggered by client reply)

| Client answer | Code action |
|---|---|
| Outstanding Balance = (a) `PV + CV` | 1-line addition in worker |
| Outstanding Balance = (b)/(c) pending request amount | new join to `account_requests` with status filter |
| Non-primary portfolios wanted too | new `portfolio_accounts` table + backfill migration (~2 days) |
| Valuation should blank on non-primary rows | 1-line CASE WHEN in SQL |
| Remove Staff from `reports:export` | remove the line from `authorization-seed.data.ts`, rerun seed on UAT |

---

## 7. Rollback plan

- Both export endpoints are additive. `GET /v1/portfolios/export` shape changes column set (breaking for any external consumer, but no external consumer exists today — client's own FE is the only caller).
- Database: no schema change. Rolling back = `git revert` the PR.
- Seed: no seed change (System Admin deny is guard-level). Rolling back does not require re-seeding.

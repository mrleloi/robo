# Task 06 — Tests (Unit + E2E)

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Test
**Depends on**: [01](./01-port-types-error.md) through [05](./05-controller-dto.md) (all implementation tasks)
**Impact on other modules**: None — separate test files

---

## Goal

Write unit tests for the handler + repository, and E2E tests for the endpoint. Ensure the feature works correctly before merging.

---

## Read first (required)

1. **[CLAUDE.md](../../CLAUDE.md)** → see test commands:
   - `bun run test` — unit tests
   - `bun run test:e2e` — E2E (uses docker-compose.e2e.yaml)
   - `jest --testPathPattern=portfolio` — run tests for a single domain
2. **Test directory structure** — explore:
   - `test/unit/` → see file naming conventions, mirrors `src/` structure
   - `test/e2e/` → see E2E test conventions, setup, teardown
   - `test/helpers/` → see test utilities, mock factories
   - `test/fixtures/` → see test data fixtures
3. **Existing unit test closest to this feature** — search `test/unit/` for files related to `portfolio` or `export`:
   - See mock patterns: how `PORTFOLIO_REPOSITORY` is mocked, how handlers are tested
4. **Existing E2E test closest to this feature** — search `test/e2e/`:
   - See how the test app is set up, auth tokens, guards
   - See how permission-protected routes are tested (403 scenarios)
   - See how responses are verified

---

## What to create

### 1. Unit test — `ExportPortfoliosHandler`

**File**: `test/unit/core/application/portfolio/queries/export-portfolios/export-portfolios.handler.spec.ts` (or per current convention)

**Test cases**:

- [ ] **Should call `findAllForExport` with correct filters** — verify port method is called with the correct filter params from the query
- [ ] **Should throw `ExportLimitExceededError` when result exceeds max** — mock repository to return > MAX rows → expect throw
- [ ] **Should return buffer and filename when result is within limit** — mock repository to return < MAX rows → expect result has buffer (truthy) + filename matches pattern `portfolios_export_YYYY-MM-DD_HHmm.xlsx`
- [ ] **Should return a valid buffer** — verify buffer is truthy, length > 0

**Mock strategy**:
- Mock `PortfolioPort` (`findAllForExport` returns mock data)
- Worker thread: can mock or run for real (if ExcelJS is available in the test env)
- If mocking the worker: mock `buildXlsxInWorker` private method via prototype override or extract as an injectable dependency

### 2. Unit test — `PortfolioRepository.findAllForExport` (optional)

**File**: `test/unit/infrastructure/persistence/repositories/portfolio/portfolio.repository.spec.ts`

**Test cases** (if time permits):

- [ ] **Should apply search filter** — verify queryBuilder `.andWhere` is called with ILIKE
- [ ] **Should NOT apply pagination** — verify `.skip()` / `.take()` are NOT called
- [ ] **Should apply sort** — verify `.orderBy` with correct column + direction

**Mock**: mock TypeORM `Repository` and `SelectQueryBuilder`

### 3. E2E test — `GET /v1/portfolios/export`

**File**: `test/e2e/portfolio-export.e2e-spec.ts` (or per convention)

**Test cases**:

- [ ] **401 — No token** → GET `/v1/portfolios/export` without auth header → expect 401
- [ ] **403 — User role (AdminOnlyGuard)** → auth as regular `User` role → expect 403
- [ ] **403 — Admin without `reports:export` permission** → auth as admin without the permission → expect 403
- [ ] **200 — Admin with permission** → auth as admin with `reports:export` → expect:
  - HTTP 200
  - `Content-Type` header contains `spreadsheetml.sheet`
  - `Content-Disposition` header contains `attachment` + `portfolios_export_` + `.xlsx`
  - Response body is non-empty binary data
- [ ] **200 + filter** → `?status=active` → expect response (verify by parsing XLSX if feasible, or verify the database query)
- [ ] **400 — Exceeds MAX_EXPORT_ROWS** → (if possible, seed enough data, or set env MAX=1 for the test) → expect 400 with error message

**Setup/Teardown**:
- Follow existing E2E conventions: how to create the test app, seed test data, clean up
- Need to seed at least 2-3 portfolios with user assignments for testing

---

## Constraints

- Test files **DO NOT** go in `src/` — they go in `test/`
- Follow existing file naming conventions (`.spec.ts`)
- Mock patterns must be consistent with existing tests
- E2E tests must clean up after themselves

---

## Done criteria

- [ ] Unit tests for handler: all test cases pass
- [ ] E2E tests: all test cases pass
- [ ] `bun run test` passes (unit)
- [ ] `bun run test:e2e` passes (E2E) — or manually verified if E2E setup is complex
- [ ] No existing tests are broken

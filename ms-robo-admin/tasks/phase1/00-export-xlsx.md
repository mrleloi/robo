# Portfolio Export — Design Doc (Phase 1)

**Date**: 2026-04-14 (revised)
**Author**: Backend team (ms-robo-admin)
**Status**: Implemented — revised after BA feedback
**Scope**: Phase 1 — single portfolio export (6 columns, 1 button per portfolio, 1 API)

---

## 1. Background & BA Requirements

### 1.1 Source — BA spec (verbatim summary)

1. **Location**: Add an "Export" button to the existing User Portfolios page (`/user-portfolios`) in the Admin panel. No new page.
2. **Export format**: Excel (`.xlsx`).
3. **Export data — basic portfolio summary** with 6 columns:
   - Portfolio ID
   - Assigned User
   - Status (`Draft` / `Active` / `Rebalancing` / `Closed`)
   - Primary (`Yes` / `No`)
   - Risk Level
   - Created Date
4. **Filters**: Export respects current screen filters. If filtering (e.g. only "Active"), export that subset. No filter → export all.
5. **Access**: Only `System Admin` / `Back Office` / `Portfolio Manager` roles can see the button.

### 1.2 Important notes from BA

> "Risk Level should be the result of the Risk Profile Questionnaire."

Verified: `portfolio.riskLevel` in the current DB traces back to the Questionnaire via 2 paths:
- **Path 1**: `SubmitQuestionnaireHandler` (user submits questionnaire).
- **Path 2**: `UpdateClientRiskProfileHandler` (admin override via `RiskProfileType` → maps to `RiskLevel`).
- **Path 3 (loophole, out of scope v1)**: `UpdatePortfolioHandler` currently accepts raw `riskLevel` in the body — not aligned with BA intent. **Noted for phase 2 refactor**, not fixed in this phase.

Conclusion: using `portfolio.riskLevel` directly is sufficient for v1.

### 1.3 Explicitly NOT in phase 1

- ❌ No per-row export button.
- ❌ No "Holdings & Target Allocations" report.
- ❌ No columns for Portfolio Manager name, Portfolio Valuation, Cash Valuation, Outstanding Balance.
- ❌ No synchronous XLSX generation on main thread — uses Worker Thread.

---

## 2. Architecture Decision

### 2.1 Backend generates XLSX + Worker Thread + Streaming response

**Decision**: Backend generates the `.xlsx` file using ExcelJS in a **Worker Thread** (to avoid blocking the event loop), and returns the file via NestJS `StreamableFile`.

**Flow**:
1. Handler fetches data from DB (non-blocking I/O)
2. Handler spawns a Worker Thread, sends plain data
3. Worker builds XLSX workbook → `writeBuffer()` → returns Buffer to main thread
4. Controller receives Buffer → sets HTTP headers → `new StreamableFile(buffer)`
5. Client receives file download directly — no xlsx library needed on FE

**Why Worker Thread**:
- ExcelJS `writeBuffer()` is **CPU-bound** (serialize XML + ZIP compress) → blocks event loop
- Worker Thread runs on a separate V8 isolate → main thread event loop stays **FREE** during build
- Scoped: only 1 worker file (~30 LOC), no impact on the rest of the project
- ExcelJS `^4.4.0` is already in `package.json`

**Trade-offs accepted**:
- Adds 1 worker file — but completely isolated
- Worker spawn has ~5ms overhead — negligible
- If further scaling is needed → switch to `WorkbookWriter` streaming (phase 2+)

### 2.2 Reuse vs. Add new

Reuse:
- `QueryAllPortfoliosDto` → reuse filter field shape (copy fields, not extend — to avoid inheriting pagination)
- `findAllPaginated` query builder logic → copy filter/sort, remove pagination

Add new:
- Query: `ExportPortfoliosQuery`
- Handler: `ExportPortfoliosHandler`
- Controller route: `GET /v1/portfolios/:id/export`
- Port method: `PortfolioPort.findForExport(portfolioId)`
- Repository impl: `PortfolioRepository.findForExport`
- Worker: `xlsx-builder.worker.ts`
- Result type: `ExportPortfoliosResult`

---

## 3. API Specification

### 3.1 Endpoint

```
GET /v1/portfolios/:id/export
```

**Controller**: `PortfolioController`
**Response**: Binary `.xlsx` file (streamed via `StreamableFile`)

### 3.2 Path params

| Param | Type | Required | Example | Note |
|---|---|---|---|---|
| `id` | string | **yes** | `PTF-00000001` | The portfolio ID to export |

**No query params.** Export always returns the single portfolio's data.

### 3.3 Response

```
HTTP 200
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="portfolio_PTF-00000001_2026-04-14_0800.xlsx"
```

**XLSX content** — sheet "Portfolios" with 6 columns:

| Column Header | Field mapping | Format |
|---|---|---|
| Portfolio ID | `portfolio.id` | Raw string |
| Assigned User | `CONCAT(users.firstName, ' ', users.lastName)` | Raw string |
| Status | `portfolio.status` | Capitalized: `Draft` / `Active` / `Rebalancing` / `Closed` |
| Primary | `portfolio.isPrimary` | `Yes` / `No` |
| Risk Level | `portfolio.riskLevel` | `HIGH` / `MEDIUM` / `LOW` |
| Created Date | `portfolio.createdAt` | `YYYY-MM-DD` |

### 3.4 Error responses

| Code | When | Source |
|---|---|---|
| 401 | No/invalid JWT | `JwtAuthGuard` |
| 403 | Missing `reports:export` permission | `PermissionGuard` |
| 404 | Portfolio not found | `NotFoundException` |
| 500 | DB error | `DomainExceptionFilter` |

---

## 4. CQRS Flow

```
PortfolioController.exportPortfolio(:id, res)
  └─> QueryBus.execute(new ExportPortfoliosQuery(portfolioId))
       └─> ExportPortfoliosHandler.execute(query)
            ├─> PortfolioPort.findForExport(portfolioId)          // DB: single row
            │    └─> PortfolioRepository.findForExport()
            │         └─> TypeORM queryBuilder.getRawOne()
            ├─> throw NotFoundException if null
            ├─> spawn Worker Thread (xlsx-builder.worker.ts)      // CPU: off main thread
            │    └─> ExcelJS Workbook → addRow → writeBuffer()
            │    └─> postMessage(buffer)                          // zero-copy transfer
            └─> return { buffer, filename }
  <─ res.set(headers) + new StreamableFile(buffer)
```

---

## 5. Sub-tasks

Detailed implementation tasks are in separate files, executed in order:

1. [01-port-types-error.md](./01-port-types-error.md) — Port method, types, domain error
2. [02-repository.md](./02-repository.md) — Repository implementation
3. [03-xlsx-worker.md](./03-xlsx-worker.md) — Worker thread XLSX builder
4. [04-handler.md](./04-handler.md) — Query + Handler
5. [05-controller-dto.md](./05-controller-dto.md) — DTO, controller route, module wiring
6. [06-tests.md](./06-tests.md) — Unit + E2E tests
7. [07-permission-docs.md](./07-permission-docs.md) — Permission seed + Swagger

---

## 6. Out of Scope (Phase 2+)

- Row-level export (per-portfolio holdings & target allocations).
- Additional columns: Portfolio Manager, Valuation, Cash, Outstanding Balance.
- True streaming (`stream.xlsx.WorkbookWriter`) for datasets > 50k rows.
- Async export job with progress tracking (bullmq / queue).
- Email delivery for large exports.
- Semaphore limit for concurrent exports.
- **Refactor Path 3 loophole** — restrict `UpdatePortfolioCommand` from accepting raw `riskLevel` update.

---

## 7. Open Questions (resolved)

| # | Q | A |
|---|---|---|
| Q1 | Backend or client builds xlsx? | **Backend builds**, streams response. |
| Q2 | Sync or Worker Thread? | **Worker Thread** — avoids blocking event loop. |
| Q3 | Risk Level source? | `portfolio.riskLevel` (traces back to Questionnaire). |
| Q4 | Need max rows cap? | Yes, `MAX_EXPORT_ROWS = 10000`. |
| Q5 | Impact on other modules? | **None** — only adds new code, no changes to existing. |

---

## 8. References

- Current controller: [portfolio.controller.ts](../../src/presentation/http/portfolio/controllers/portfolio.controller.ts)
- Module: [portfolio.module.ts](../../src/presentation/modules/portfolio.module.ts)
- Filter DTO: [query-all-portfolios.dto.ts](../../src/presentation/http/portfolio/dto/query-all-portfolios.dto.ts)
- Repository: [portfolio.repository.ts](../../src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts)
- Port interface: [portfolio.port.ts](../../src/core/application/portfolio-request/ports/portfolio.port.ts)
- Domain errors pattern: [portfolio errors](../../src/core/domain/portfolio/errors/)
- Exception filter: [domain-exception.filter.ts](../../src/presentation/http/shared/filters/domain-exception.filter.ts)
- Permissions: [permissions.ts](../../src/shared/constants/permissions.ts)
- StreamableFile pattern: [files.controller.ts](../../src/presentation/http/files/controllers/files.controller.ts)
- Export pattern (CSV/JSON): [instrument.controller.ts](../../src/presentation/http/instrument/controllers/instrument.controller.ts)
- Project conventions: [CLAUDE.md](../../CLAUDE.md)

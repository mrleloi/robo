# Portfolio Export — Design Doc (Phase 1)

**Date**: 2026-04-14
**Author**: Backend team (ms-robo-admin)
**Status**: Design approved, ready for implementation plan
**Scope**: Phase 1 — BA spec v1 only (6 columns, 1 button, 1 API)

---

## 1. Background & BA Requirements

### 1.1 Source — BA spec (verbatim summary)

1. **Location**: Add an "Export" button to the existing User Portfolios page (`/user-portfolios`) in the Admin panel. Không xây page mới.
2. **Export format**: Excel (`.xlsx`).
3. **Export data — basic portfolio summary** với 6 cột:
   - Portfolio ID
   - Assigned User
   - Status (`Draft` / `Active` / `Rebalancing` / `Closed`)
   - Primary (`Yes` / `No`)
   - Risk Level
   - Created Date
4. **Filters**: Export respects current screen filters. Nếu đang filter (ví dụ chỉ "Active"), export đúng tập đó. Không filter → export tất cả.
5. **Access**: Chỉ các role `System Admin` / `Back Office` / `Portfolio Manager` thấy button.

### 1.2 Ghi chú quan trọng từ BA

> "Risk Level should be the result of the Risk Profile Questionnaire."

→ Đã verify: `portfolio.riskLevel` trong DB hiện tại trace về Questionnaire qua 2 luồng:
- **Path 1**: `SubmitQuestionnaireHandler` (user submit questionnaire).
- **Path 2**: `UpdateClientRiskProfileHandler` (admin override bằng `RiskProfileType` → map sang `RiskLevel`).
- **Path 3 (loophole, ngoài scope v1)**: `UpdatePortfolioHandler` hiện nhận raw `riskLevel` trong body — không đúng tinh thần BA. **Ghi nhận làm refactor note cho phase sau**, không fix trong phase này.

Kết luận: dùng trực tiếp `portfolio.riskLevel` là đủ đúng cho v1.

### 1.3 Những thứ KHÔNG có trong phase 1

Để tránh scope creep (các nội dung từng bàn trong session trước):

- ❌ Không có button/export ở mỗi row.
- ❌ Không có report "Holdings & Target Allocations".
- ❌ Không có cột Portfolio Manager name, Portfolio Valuation, Cash Valuation, Outstanding Balance.
- ❌ Không có streaming, worker thread, ExcelJS trên backend.
- ❌ Không tạo file `.xlsx` ở backend — client tự build.

---

## 2. Architecture Decision

### 2.1 Backend trả JSON, client build xlsx

**Quyết định**: Backend chỉ expose **1 REST endpoint trả JSON**. Frontend dùng `exceljs` / `xlsx` / `sheetjs` trong browser để build file `.xlsx` và trigger download.

**Lý do**:
- Scope v1 chỉ 6 field thuần từ 1 bảng (`portfolio` + join `users`) — không cần cross-domain aggregation.
- Tránh CPU-blocking event loop trên Node (exceljs là pure JS, chặn main thread trong quá trình tạo workbook).
- Tránh complexity không cần thiết: không cần streaming API (`stream.xlsx.WorkbookWriter`), không cần semaphore throttle, không cần worker threads, không cần queue/bullmq.
- Backend monolithic hiện chạy `@nestjs/cqrs` in-process trên single event loop — giữ endpoint I/O-only là an toàn nhất.
- Volume realistic trong v1: vài trăm → vài nghìn row. Payload JSON nhỏ (< 1MB). Browser build xlsx < 1s.

**Trade-off chấp nhận**:
- Client phải có lib xlsx trong bundle (~200KB gzipped) — đã OK với admin panel.
- Không phù hợp khi dataset lớn (> 50k rows). Khi scale, revisit sang backend streaming.

### 2.2 Reuse vs. Add new

Reuse:
- `GetAllPortfoliosHandler` **KHÔNG reuse trực tiếp** — handler này có pagination bắt buộc, còn export muốn toàn bộ. Sẽ thêm handler mới riêng.
- `QueryAllPortfoliosDto` — reuse shape filter (search, riskLevel, companyId, status, userId, sortBy, sortOrder), bỏ `page`/`limit`.
- `PortfolioPort.findAllPaginated` — **KHÔNG reuse**. Sẽ thêm method `findAllForExport(filters)` không pagination.

Add new:
- Query: `ExportPortfoliosQuery`
- Handler: `ExportPortfoliosHandler`
- Controller route: `GET /v1/portfolios/export`
- DTO: `ExportPortfoliosQueryDto` (extends filter shape), `PortfolioExportRowDto`, `PortfolioExportResponseDto`
- Port method: `PortfolioPort.findAllForExport(filters): Promise<PortfolioExportRow[]>`
- Repository impl: `PortfolioRepository.findAllForExport`

---

## 3. API Specification

### 3.1 Endpoint

```
GET /v1/portfolios/export
```

**Controller**: `PortfolioController` (tệp [portfolio.controller.ts](../../../src/presentation/http/portfolio/controllers/portfolio.controller.ts))

**Guards / decorators**:
- Global: `JwtAuthGuard` + `AdminOnlyGuard` (đã apply toàn app).
- Route: `@UseGuards(PermissionGuard)` + `@RequirePermission(Permissions.REPORTS_EXPORT)`.
- `@ApiTags('Portfolios')`, `@ApiBearerAuth()`, `@ApiOperation`, `@ApiOkResponse`.

### 3.2 Query params (`ExportPortfoliosQueryDto`)

Shape giống `QueryAllPortfoliosDto` nhưng **bỏ `page` và `limit`**:

| Param | Type | Required | Example | Ghi chú |
|---|---|---|---|---|
| `search` | string | no | `Growth` | Match portfolio name hoặc user full name (ILIKE) |
| `riskLevel` | string | no | `high` | `low` / `medium` / `high` |
| `companyId` | string | no | `CMP-00000001` | |
| `status` | `PortfolioStatus` enum | no | `active` | `draft` / `active` / `rebalancing` / `closed` |
| `userId` | string | no | `USR-00000001` | |
| `sortBy` | string | no | `createdAt` | `createdAt` / `name` / `riskLevel` |
| `sortOrder` | `'ASC'` \| `'DESC'` | no | `DESC` | |

### 3.3 Response shape

**HTTP 200** — `PortfolioExportResponseDto`:

```json
{
  "data": [
    {
      "portfolioId": "PTF-00000001",
      "assignedUser": "Nguyen Van A",
      "userId": "USR-00000001",
      "status": "active",
      "isPrimary": true,
      "riskLevel": "MEDIUM",
      "createdAt": "2026-01-15T10:30:00.000Z"
    }
  ],
  "total": 150,
  "exportedAt": "2026-04-14T08:00:00.000Z"
}
```

**Field mapping BA → response**:

| BA column | Response field | Nguồn |
|---|---|---|
| Portfolio ID | `portfolioId` | `portfolio.id` |
| Assigned User | `assignedUser` | `CONCAT(users.firstName, ' ', users.lastName)` — reuse pattern từ `findAllPaginated` |
| Status | `status` | `portfolio.status` (raw enum; client format capitalize) |
| Primary | `isPrimary` | `portfolio.isPrimary` (boolean; client map `Yes`/`No`) |
| Risk Level | `riskLevel` | `portfolio.riskLevel` (`HIGH`/`MEDIUM`/`LOW`) |
| Created Date | `createdAt` | `portfolio.createdAt` (ISO string; client format `YYYY-MM-DD`) |

`userId` thêm vào response (không trong BA 6 cột) để FE có thể deep-link / tra cứu nếu cần — không render vào sheet xlsx.

### 3.4 Error responses

| Code | Khi nào | Từ đâu |
|---|---|---|
| 401 | No/invalid JWT | `JwtAuthGuard` |
| 403 | Không có `reports:export` permission | `PermissionGuard` |
| 403 | Role không phải admin (User thường) | `AdminOnlyGuard` |
| 400 | Query param sai enum/type | `class-validator` |
| 500 | DB lỗi | `DomainExceptionFilter` → generic |

### 3.5 Pagination & limit guard

Endpoint **không pagination** nhưng để bảo vệ server / client, thêm **hard cap `MAX_EXPORT_ROWS = 10_000`** trong handler. Nếu filter result > cap → throw `ExportLimitExceededError` (400) với message hướng dẫn user thu hẹp filter. (Giá trị cấu hình qua env `PORTFOLIO_EXPORT_MAX_ROWS`, default 10000.)

---

## 4. CQRS Flow

```
PortfolioController.exportPortfolios(query, req)
  └─> QueryBus.execute(new ExportPortfoliosQuery(filters))
       └─> ExportPortfoliosHandler.execute(query)
            └─> PortfolioPort.findAllForExport(filters)    // injected via PORTFOLIO_REPOSITORY
                 └─> PortfolioRepository.findAllForExport()
                      └─> TypeORM queryBuilder.getRawMany()
       <─ PortfolioExportRow[]
  <─ map → PortfolioExportResponseDto
```

Tất cả layer tuân thủ Clean Architecture hiện có trong project.

---

## 5. Implementation Tasks — Phase 1

### Layer: Core / Application

- [ ] **Task 1.1** — Tạo `ExportPortfoliosQuery` tại `src/core/application/portfolio/queries/export-portfolios/export-portfolios.query.ts`. Constructor nhận filters: `search?`, `riskLevel?`, `companyId?`, `status?`, `userId?`, `sortBy?`, `sortOrder?`.
- [ ] **Task 1.2** — Tạo `ExportPortfoliosHandler` tại cùng folder. Inject `PORTFOLIO_REPOSITORY`. Gọi `findAllForExport(filters)`. Enforce `MAX_EXPORT_ROWS` check → throw `ExportLimitExceededError` nếu vượt.
- [ ] **Task 1.3** — Định nghĩa port method `findAllForExport(filters: PortfolioExportFilters): Promise<PortfolioExportRow[]>` trong `PortfolioPort` (tại `core/application/portfolio-request/ports`).
- [ ] **Task 1.4** — Tạo type `PortfolioExportRow` (raw shape từ repo) và `PortfolioExportFilters` trong ports layer.
- [ ] **Task 1.5** — Tạo domain error `ExportLimitExceededError` tại `core/domain/portfolio/errors/` kế thừa `DomainException`. Đăng ký HTTP 400 trong `domainExceptionStatusMap`.

### Layer: Infrastructure / Persistence

- [ ] **Task 2.1** — Implement `PortfolioRepository.findAllForExport` tại [portfolio.repository.ts](../../../src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts). Query builder giống `findAllPaginated` (same joins, same filters, same sort) nhưng:
  - Không `.skip()` / `.take()`.
  - Chỉ select đúng 6 field cần + `userId` (không cần `name`, `description`, `companyId` trong select).
  - Return mapped `PortfolioExportRow[]` (flat shape, không nested `portfolio: {...}` như pagination result).
- [ ] **Task 2.2** — Extract common filter logic (`applyFilters(qb, filters)`) giữa `findAllPaginated` và `findAllForExport` nếu nhiều duplication — optional refactor inline.

### Layer: Presentation / HTTP

- [ ] **Task 3.1** — Tạo `ExportPortfoliosQueryDto` tại `src/presentation/http/portfolio/dto/export-portfolios-query.dto.ts`. Extends shape của `QueryAllPortfoliosDto` nhưng **không include `page`/`limit`**. Dùng composition (copy fields) thay vì extends để tránh kế thừa pagination.
- [ ] **Task 3.2** — Tạo `PortfolioExportRowDto` + `PortfolioExportResponseDto` tại `src/presentation/http/portfolio/dto/portfolio-export-response.dto.ts`. Field list theo mục 3.3. Thêm `@ApiProperty` cho Swagger.
- [ ] **Task 3.3** — Thêm route handler `exportPortfolios` trong [portfolio.controller.ts](../../../src/presentation/http/portfolio/controllers/portfolio.controller.ts):
  - `@Get('export')` **đặt trước `@Get(':id')`** để tránh conflict route `:id` match `'export'`.
  - `@UseGuards(PermissionGuard)` + `@RequirePermission(Permissions.REPORTS_EXPORT)`.
  - `@HttpCode(HttpStatus.OK)`.
  - Nhận `@Query() query: ExportPortfoliosQueryDto`.
  - Dispatch `ExportPortfoliosQuery` qua `queryBus`.
  - Return `PortfolioExportResponseDto` với `data`, `total`, `exportedAt: new Date().toISOString()`.
  - Thêm Swagger `@ApiOperation`, `@ApiOkResponse`, `@ApiForbiddenResponse`.

### Layer: Module wiring

- [ ] **Task 4.1** — Đăng ký `ExportPortfoliosHandler` trong `QueryHandlers` array của [portfolio.module.ts](../../../src/presentation/modules/portfolio.module.ts).

### Layer: Exception handling

- [ ] **Task 5.1** — Thêm mapping `ExportLimitExceededError → 400` vào `domainExceptionStatusMap` tại `src/presentation/http/shared/filters/domain-exception.filter.ts`.

### Layer: Tests

- [ ] **Task 6.1** — Unit test cho `ExportPortfoliosHandler`:
  - Gọi `findAllForExport` đúng filter.
  - Throw `ExportLimitExceededError` khi result > cap.
  - Pass khi result ≤ cap.
- [ ] **Task 6.2** — Unit test cho `PortfolioRepository.findAllForExport`:
  - Apply đúng các filter (search, riskLevel, status, companyId, userId).
  - Không apply pagination.
  - Sort order đúng.
- [ ] **Task 6.3** — E2E test cho `GET /v1/portfolios/export`:
  - 401 khi không có token.
  - 403 khi user không có `reports:export` permission.
  - 403 khi role `User` thường (bị `AdminOnlyGuard`).
  - 200 + data đúng khi admin có permission.
  - Respect filter `status=active` → chỉ trả portfolio active.
  - 400 khi vượt `MAX_EXPORT_ROWS`.

### Layer: Permission seed / DB

- [ ] **Task 7.1** — Verify `reports:export` permission đã có seed trong DB (có trong `Permissions` const; kiểm tra `src/infrastructure/persistence/seeds/` để chắc đã được insert + assign cho role `SystemAdministrator` / `BackOfficeUser` / `Staff`). Thêm seed migration nếu chưa có.

### Layer: Observability

- [ ] **Task 8.1** — Thêm log audit trong `ExportPortfoliosHandler`: log `userId` + filters + `total` rows exported + `exportedAt`. Dùng Pino logger có sẵn. **Không log payload content** (privacy).

### Layer: Documentation

- [ ] **Task 9.1** — Update Swagger description để FE biết contract.
- [ ] **Task 9.2** — Ghi note trong design doc này về Path 3 loophole (`UpdatePortfolioHandler` nhận raw `riskLevel`) — **out-of-scope phase 1**, đưa vào backlog phase sau.

---

## 6. Acceptance Criteria

- [ ] Admin user với `reports:export` permission gọi `GET /v1/portfolios/export?status=active` → nhận JSON với đúng các portfolio đang `active`, không pagination.
- [ ] Response chứa đủ 6 cột BA yêu cầu (+ `userId` phụ trợ).
- [ ] User thường (role `User`) gọi endpoint → 403.
- [ ] Admin không có `reports:export` → 403.
- [ ] Filter trên UI (search, riskLevel, status) được map 1-1 sang query params của endpoint.
- [ ] Khi filter result > 10000 rows → 400 với message rõ ràng.
- [ ] FE build xlsx từ response JSON thành công với 6 cột đúng format:
  - `Primary`: `Yes` / `No`
  - `Status`: `Draft` / `Active` / `Rebalancing` / `Closed` (capitalized)
  - `Created Date`: `YYYY-MM-DD`
  - `Risk Level`: `HIGH` / `MEDIUM` / `LOW`
- [ ] Filename xlsx từ FE: `portfolios_export_YYYY-MM-DD_HHmm.xlsx`.
- [ ] Unit + E2E test pass.

---

## 7. Out of Scope (Phase 2+)

- Row-level export (per-portfolio holdings & target allocations).
- Additional columns: Portfolio Manager, Valuation, Cash, Outstanding Balance.
- Backend-generated xlsx (streaming + ExcelJS + worker threads).
- Async export job với progress tracking (bullmq / queue).
- Email delivery khi export quá lớn.
- **Refactor Path 3 loophole** — restrict `UpdatePortfolioCommand` không cho phép raw `riskLevel` update; chỉ cho phép đổi riskLevel qua `UpdateClientRiskProfileCommand`.

---

## 8. Open Questions (resolved)

| # | Q | A |
|---|---|---|
| Q1 | Backend hay client build xlsx? | **Client build**, backend trả JSON. |
| Q2 | 1 button hay 2 button? | **1 button** (bám BA v1). |
| Q3 | Risk Level nguồn từ đâu? | `portfolio.riskLevel` (trace được về Questionnaire). |
| Q4 | Có cần max rows cap? | Có, `MAX_EXPORT_ROWS = 10000`. |
| Q5 | Include `userId` trong response không? | Có (phụ trợ, không render vào xlsx). |

---

## 9. References

- Controller hiện tại: [portfolio.controller.ts](../../../src/presentation/http/portfolio/controllers/portfolio.controller.ts)
- Module: [portfolio.module.ts](../../../src/presentation/modules/portfolio.module.ts)
- DTO filter: [query-all-portfolios.dto.ts](../../../src/presentation/http/portfolio/dto/query-all-portfolios.dto.ts)
- Repository: [portfolio.repository.ts](../../../src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts)
- Permissions: [permissions.ts](../../../src/shared/constants/permissions.ts) — `REPORTS_EXPORT: 'reports:export'`
- Project conventions: [CLAUDE.md](../../../CLAUDE.md)

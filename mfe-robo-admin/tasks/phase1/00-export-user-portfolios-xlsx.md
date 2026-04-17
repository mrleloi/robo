# Overview: Export XLSX button — User Portfolios page

## Goal

Thêm button "Export" vào header trang `/user-portfolios`. Click → browser tải file `.xlsx` do backend render (Portfolio ID, Assigned User, Status, Primary, Risk Level, Created Date). One-click, không modal, không param.

## Endpoint (verified qua swagger `localhost:3002`)

```
GET /api/v1/portfolios/export
Auth:     Bearer JWT
Response: 200 — XLSX binary
Errors:   401 Unauthorized | 403 Missing `reports:export` permission
Query:    (none — backend export all)
```

## Architecture tóm tắt

Copy 1-1 pattern của export users hiện có:

- API method dùng `apiManager.getInstance().get(url, { responseType: 'blob' })`
- Hook `useMutation` tạo blob URL → anchor download → revoke → toast
- Button trong `PageHeader.actions`, wrapped bởi `<PermissionGate permission="reports:export">`

**Trade-off**: export toàn bộ, không theo filter hiện tại của page (backend chưa support). Revisit khi backend thêm query params.

## Files sẽ động tới

| Purpose        | File                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API method mới | [src/features/portfolio-management/apis/user-portfolios.ts](../../src/features/portfolio-management/apis/user-portfolios.ts)                           |
| Hook mới       | [src/features/portfolio-management/hooks/useUserPortfolios.ts](../../src/features/portfolio-management/hooks/useUserPortfolios.ts)                     |
| UI button      | [src/features/portfolio-management/pages/UserPortfolioListPage.tsx](../../src/features/portfolio-management/pages/UserPortfolioListPage.tsx)           |
| Tests API      | [src/features/portfolio-management/apis/user-portfolios.test.ts](../../src/features/portfolio-management/apis/user-portfolios.test.ts)                 |
| Tests hook     | [src/features/portfolio-management/hooks/useUserPortfolios.test.tsx](../../src/features/portfolio-management/hooks/useUserPortfolios.test.tsx)         |
| Tests page     | [src/features/portfolio-management/pages/UserPortfolioListPage.test.tsx](../../src/features/portfolio-management/pages/UserPortfolioListPage.test.tsx) |
| MSW handler    | [src/test/mocks/handlers.ts](../../src/test/mocks/handlers.ts)                                                                                         |

## Reference pattern (bắt buộc đọc trước khi bắt đầu)

- API export users — [users.ts:44](../../src/features/user-management/apis/users.ts#L44)
- Hook export users — [useUsers.ts:138-158](../../src/features/user-management/hooks/useUsers.ts#L138-L158)
- `PageHeader.actions` slot — [PageHeader.tsx:13,41](../../src/core/components/PageHeader.tsx#L13)
- Permission gate — [PermissionGate.tsx](../../src/core/auth/components/PermissionGate.tsx)
- apiManager quirks — [apiManager.ts](../../src/core/api/apiManager.ts) (auto-refresh 401, auto-inject `companyId` trên POST/PUT/PATCH)

## Task sequence

Chạy tuần tự, mỗi task phải pass verification mới qua task kế.

1. [01-api-export-method.md](./01-api-export-method.md) — API layer
2. [02-hook-use-export.md](./02-hook-use-export.md) — Hook layer
3. [03-ui-export-button.md](./03-ui-export-button.md) — UI wiring
4. [04-tests.md](./04-tests.md) — Unit tests + MSW handler
5. [05-final-gates.md](./05-final-gates.md) — typecheck/lint/test/build

## Feature-level Acceptance Criteria (gate cuối)

- [ ] Button "Export" hiển thị top-right `/user-portfolios` khi user có `reports:export` (hoặc `*:*`)
- [ ] Button ẩn khi user không có permission
- [ ] Click → tải `user-portfolios-<YYYY-MM-DD>.xlsx`, mở được bằng Excel/Numbers
- [ ] File chứa đủ columns: Portfolio ID, Assigned User, Status, Primary (Yes/No), Risk Level, Created Date
- [ ] Button có trạng thái loading trong lúc request, không cho double-click
- [ ] 401 → apiManager auto-refresh; 403 → toast error; network error → toast error
- [ ] `bun run typecheck && bun run lint && bun run test && bun run build` đều xanh

## Out of Scope (Phase 2+)

- Filter-aware export — backend cần thêm query params trước
- Date-range / column-picker modal
- Async export (job + email link) cho dataset lớn
- Format khác: CSV / JSON / PDF

## Open Questions (đã resolve)

| Question      | Answer                                                                               |
| ------------- | ------------------------------------------------------------------------------------ |
| Endpoint?     | `GET /v1/portfolios/export`                                                          |
| Permission?   | `reports:export`                                                                     |
| Query params? | Không — export all                                                                   |
| Filename?     | `user-portfolios-YYYY-MM-DD.xlsx`; ưu tiên đọc `Content-Disposition` nếu backend gửi |
| Format?       | XLSX (binary do backend render, không client-side)                                   |

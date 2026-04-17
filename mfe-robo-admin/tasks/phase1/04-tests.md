# Task 04 — Unit tests + MSW handler

**Depends on**: 01, 02, 03
**Blocks**: 05

## Goal

Cover 3 lớp mới bằng unit tests, giữ coverage threshold 30% và tránh regression:

- API method `exportAll` gọi đúng path + `responseType`.
- Hook success tạo blob download và toast; hook error toast lỗi.
- Page button gated bởi permission; click invoke mutation.

Thêm MSW handler cho `/v1/portfolios/export` vào base handlers để không bị `onUnhandledRequest: 'error'` fail test.

## Context cần đọc trước khi code

1. [src/test/mocks/handlers.ts](../../src/test/mocks/handlers.ts) — thêm handler mới. Xem style khai báo handler cho endpoint GET hiện có để copy pattern.
2. [src/test/setup.ts](../../src/test/setup.ts) — biết `localStorage`, `window.location`, `matchMedia` đã mock. **`URL.createObjectURL` / `revokeObjectURL` chưa chắc đã mock** — kiểm tra; nếu chưa, mock trong test file (không sửa global setup).
3. [src/features/user-management/hooks/useUsers.test.tsx](../../src/features/user-management/hooks/useUsers.test.tsx) — tham chiếu cách test export (nếu có scenario export).
4. [src/features/portfolio-management/apis/user-portfolios.test.ts](../../src/features/portfolio-management/apis/user-portfolios.test.ts) — file sẽ mở rộng; xem pattern hiện có.
5. [src/features/portfolio-management/hooks/useUserPortfolios.test.tsx](../../src/features/portfolio-management/hooks/useUserPortfolios.test.tsx) — file sẽ mở rộng; xem cách wrap với `QueryClientProvider` (có thể dùng helper từ `src/test/utils/render.tsx`).
6. [src/features/portfolio-management/pages/UserPortfolioListPage.test.tsx](../../src/features/portfolio-management/pages/UserPortfolioListPage.test.tsx) — file sẽ mở rộng.

## Actions

### 4.1 — MSW handler

- Mở `src/test/mocks/handlers.ts`.
- Thêm handler `GET http://localhost:3002/api/v1/portfolios/export`:
  - Trả `HttpResponse` với body là `ArrayBuffer` nhỏ (4-8 bytes), `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="user-portfolios-test.xlsx"`.
- Đặt gần các handler `/v1/portfolios` khác để dễ tìm.

### 4.2 — API test (`apis/user-portfolios.test.ts`)

Thêm scenario:

- **Happy path**: gọi `userPortfoliosApi.exportAll()` → response.status === 200, `response.data` là Blob / ArrayBuffer, path request đúng `/v1/portfolios/export`.
- Assert request có header `Authorization: Bearer <token>` (đã inject bởi apiManager — verify bằng cách set token vào localStorage trước khi gọi và dùng MSW callback `request.headers.get('authorization')`).
- **Negative**: override handler trả 403 → assert promise reject với error có status 403.

### 4.3 — Hook test (`hooks/useUserPortfolios.test.tsx`)

Thêm 2 scenarios cho `useExportUserPortfolios`:

**Scenario success**:

- Mock `window.URL.createObjectURL` → `vi.fn(() => 'blob:fake')`.
- Mock `window.URL.revokeObjectURL` → `vi.fn()`.
- Spy `HTMLAnchorElement.prototype.click` hoặc spy `document.createElement` để intercept anchor.
- Render hook với `QueryClientProvider`, `act(() => result.current.mutate())`.
- `waitFor(() => expect(result.current.isSuccess).toBe(true))`.
- Assert:
  - `createObjectURL` được gọi 1 lần với Blob argument (check `type` chứa `spreadsheetml`).
  - Anchor `.download` match regex `/^user-portfolios-.*\.xlsx$/` (hoặc nếu đọc từ `Content-Disposition` → match `user-portfolios-test.xlsx`).
  - `revokeObjectURL` được gọi với `'blob:fake'`.
  - `toast.success` called (dùng `vi.mock('sonner')`).

**Scenario error**:

- Override MSW handler để endpoint trả 403.
- `mutate()` → `waitFor(() => expect(result.current.isError).toBe(true))`.
- Assert `toast.error` called với message chứa `'export'` hoặc error message.
- `createObjectURL` **không** được gọi.

### 4.4 — Page test (`pages/UserPortfolioListPage.test.tsx`)

Thêm scenarios:

**Button hiển thị khi có permission**:

- Mock auth store để user có permission `reports:export` (hoặc `*:*`).
- Render page.
- `getByRole('button', { name: /export/i })` → phải tồn tại.

**Button ẩn khi thiếu permission**:

- Mock user chỉ có `portfolio:read` (không `reports:export`, không `*`).
- Render page.
- `queryByRole('button', { name: /export/i })` → `null`.

**Click invoke mutation**:

- Spy mutation function (mock `useExportUserPortfolios` với `vi.mock`).
- User click button → assert `mutate` được call 1 lần, không argument.
- Button hiện "Exporting..." khi `isPending = true` (test 2 render states).

## Không được làm

- ❌ Không test implementation detail của `createObjectURL` (browser internal) — chỉ assert hook gọi đúng.
- ❌ Không skip mock `URL.createObjectURL` — jsdom thiếu default impl, test sẽ throw.
- ❌ Không commit test data lớn / file XLSX thật — dùng ArrayBuffer vài byte.
- ❌ Không hạ coverage threshold để pass.
- ❌ Không disable MSW `onUnhandledRequest: 'error'` — thêm handler vào.

## Deliverable

- 1 handler mới trong `src/test/mocks/handlers.ts`.
- Scenarios mới trong 3 file test nêu trên. Không tạo file test mới trừ khi scope yêu cầu.

## Verification

```bash
bun run test                   # tất cả scenario pass
bun run test:coverage          # threshold 30% vẫn xanh
```

- Chạy lại `bun run typecheck && bun run lint` sau khi sửa test file (lint áp dụng cả `.test.tsx`).
- Đọc coverage report: các dòng mới trong API/hook/page có được cover.

## Exit criterion

- Toàn bộ test pass (không skip, không `.only`).
- Coverage ≥ 30% ở mọi metric.
- Không còn warning MSW unhandled request.

## Gotchas

- MSW v2 syntax: `http.get(url, async ({ request }) => HttpResponse.arrayBuffer(buf, { headers: {...} }))`.
- Testing Library `userEvent` async — dùng `await user.click(...)`.
- `vi.mock('sonner')` cần đặt đầu file test, hoisted.
- Khi mock `useExportUserPortfolios` trong page test, nhớ return shape khớp `UseMutationResult` đủ các field dùng trong component (`mutate`, `isPending`).
- Nếu test trước đó render page với `<BrowserRouter>` qua helper `src/test/utils/render.tsx` — reuse, đừng tự setup router.

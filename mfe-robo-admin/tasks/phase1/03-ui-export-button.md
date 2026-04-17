# Task 03 — Wire Export button vào UserPortfolioListPage

**Depends on**: 01, 02
**Blocks**: 04 (page test), 05

## Goal

Trang `/user-portfolios` hiển thị button "Export" ở top-right (slot `actions` của `PageHeader`), gated bởi permission `reports:export`, click → invoke hook task 02, hiển thị loading state khi đang request.

## Context cần đọc trước khi code

1. [src/features/portfolio-management/pages/UserPortfolioListPage.tsx](../../src/features/portfolio-management/pages/UserPortfolioListPage.tsx) — file sẽ sửa. Chú ý:
   - Import `Button` từ `@heroui/react` đã có sẵn.
   - `PageHeader` đang dùng không có prop `actions` → phải thêm.
2. [src/core/components/PageHeader.tsx](../../src/core/components/PageHeader.tsx) — xác nhận prop `actions?: ReactNode` hỗ trợ sẵn (line 13, 41). Không sửa component này.
3. [src/core/auth/components/PermissionGate.tsx](../../src/core/auth/components/PermissionGate.tsx) — API của component để wrap button. Xem cách pass `permission` prop.
4. [src/core/auth/utils/permissions.ts](../../src/core/auth/utils/permissions.ts) — verify `reports:export` code (hoặc family `reports:*`) có được handle. Nếu permission code chưa đăng ký trong file này, cần bàn lại (không tự ý thêm — mở open question).
5. Icon `Download` từ `lucide-react` đã được các trang khác dùng (xem [ExportReportModal.tsx](../../src/features/withdrawal-requests/components/ExportReportModal.tsx)).

## Actions

1. Mở `UserPortfolioListPage.tsx`.
2. Import thêm:
   - `useExportUserPortfolios` từ `../hooks/useUserPortfolios`.
   - `PermissionGate` từ core auth components (theo alias `@core/...` hoặc relative path, khớp convention của file — hiện file đang dùng relative `../../../core/...`).
   - Icon `Download` từ `lucide-react`.
3. Trong function component:
   - Gọi `const exportMutation = useExportUserPortfolios()`.
4. Tạo element `exportAction`:
   - `<PermissionGate permission="reports:export">`
     - Bọc `<Button size="sm" variant="primary" onPress={() => exportMutation.mutate()} isDisabled={exportMutation.isPending}>`
     - Bên trong: `<Download size={14} />` + text `{exportMutation.isPending ? 'Exporting...' : 'Export'}`.
   - `</PermissionGate>`
5. Truyền `exportAction` vào prop `actions` của `<PageHeader>`.
6. Không đổi layout phần còn lại (FilterBar, DataTable, bulkActions giữ nguyên).

## Không được làm

- ❌ Không đổi signature `PageHeader` / thêm prop mới vào component.
- ❌ Không duplicate logic download vào page — mọi thứ trong hook.
- ❌ Không thêm modal / date picker — task này one-click download.
- ❌ Không truyền filter params (`search`, `status`...) xuống hook — scope phase này là export all.
- ❌ Không wrap `PermissionGate` lồng nhau với cái khác đã có; mỗi action có gate riêng.
- ❌ Không gắn toast ở UI layer — hook đã toast rồi.

## Deliverable

- Diff gọn vào `UserPortfolioListPage.tsx`: 3 import mới, 1 hook call, 1 JSX element cho `actions`.
- Không đổi test file trong task này (tests ở task 04).

## Verification

```bash
bun run typecheck
bun run lint
bun run dev            # manual test
```

**Manual test script** (với token `*:*` đã cung cấp):

1. `bun run dev`, mở `http://localhost:5173/user-portfolios` (đã login).
2. Xác nhận button "Export" xuất hiện ở top-right header.
3. Click Export → button chuyển "Exporting..." → browser tải file `user-portfolios-<today>.xlsx`.
4. Mở file bằng Excel/Numbers → có 6 columns: Portfolio ID, Assigned User, Status, Primary, Risk Level, Created.
5. Mở DevTools Network → request `GET /api/v1/portfolios/export` status 200, `Content-Type` là XLSX MIME.
6. Negative: log ra bằng account không có `reports:export` (tạm comment permissions ở store hoặc dùng token khác) → button không render.
7. Simulate 401: clear access token rồi click → auto-refresh chạy, request retry (quan sát network tab).

## Exit criterion

- Typecheck + lint xanh.
- Manual test 7 bước trên đều pass.
- Layout không vỡ ở mobile viewport (375px) — button xuống hàng gọn gàng hoặc giữ inline.

## Gotchas

- HeroUI `Button` dùng `onPress`, không `onClick`.
- Icon `Download` từ `lucide-react` — đừng nhầm với `@heroui/icons`.
- Nếu `reports:export` chưa có trong permissions registry → báo lại thay vì tự thêm; có thể cần coordinate với backend/BA.
- `PermissionGate` render nothing khi không đủ quyền — đủ để ẩn button; không cần thêm điều kiện.

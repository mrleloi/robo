# Task 02 — Add `useExportUserPortfolios` hook

**Depends on**: 01 (API method phải tồn tại)
**Blocks**: 03, 04

## Goal

Một TanStack Query `useMutation` hook không nhận argument. Khi gọi `mutate()`:

- Request `exportAll()` từ API layer (task 01).
- Success → biến blob thành file download trong browser, toast success.
- Error → toast error với message từ error.

Không invalidate query key nào (export không đổi data).

## Context cần đọc trước khi code

1. [src/features/portfolio-management/hooks/useUserPortfolios.ts](../../src/features/portfolio-management/hooks/useUserPortfolios.ts) — file sẽ sửa. Quan sát pattern: `useMutation({ mutationFn, onSuccess, onError })`, toast từ `sonner`.
2. [src/features/user-management/hooks/useUsers.ts](../../src/features/user-management/hooks/useUsers.ts) lines 138-158 — **blueprint chính**. Copy cấu trúc download (Blob → createObjectURL → anchor click → revoke), adapt cho XLSX.
3. MIME type XLSX chuẩn: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.

## Actions

1. Mở `hooks/useUserPortfolios.ts`. Giữ nguyên `userPortfolioKeys` và các hooks hiện có.
2. Export một hàm mới `useExportUserPortfolios` (tên khớp convention `use<Action><Entity>` của repo).
3. Bên trong: `useMutation` với:
   - `mutationFn`: arrow function không tham số, gọi `userPortfoliosApi.exportAll()` (tên method đã thống nhất ở task 01).
4. Trong `onSuccess(response)`:
   - Lấy `response.data` (Blob).
   - **Filename** — logic ưu tiên:
     1. Đọc `response.headers['content-disposition']`, parse `filename="..."` bằng regex đơn giản.
     2. Fallback: `user-portfolios-${new Date().toISOString().slice(0, 10)}.xlsx`.
   - Tạo `new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })`.
   - `const url = window.URL.createObjectURL(blob)`.
   - Tạo `document.createElement('a')`, set `href = url`, `download = filename`, append vào `document.body`, `.click()`, remove khỏi DOM.
   - `window.URL.revokeObjectURL(url)` — bắt buộc tránh memory leak.
   - `toast.success('Portfolios exported successfully')` (phrase nhất quán với `useExportUsers`).
5. Trong `onError(error: Error)`:
   - `toast.error(error.message || 'Failed to export portfolios')`.
6. Không cần `useQueryClient` / invalidate.

## Không được làm

- ❌ Không tạo file XLSX phía client (không import `xlsx` / `exceljs`).
- ❌ Không lưu blob vào state — side-effect 1 lần, xong là xong.
- ❌ Không `throw` trong `onSuccess`.
- ❌ Không skip `revokeObjectURL` — leak memory trong SPA chạy dài.
- ❌ Không gộp logic download vào API method — API trả blob thô, hook lo DOM side-effect.
- ❌ Không dùng `saveAs` / file-saver package — pattern users-export không dùng, giữ nhất quán.

## Deliverable

- Thêm 1 hook `useExportUserPortfolios` vào cuối file (sau `useCreatePortfolioChangeRequest`).
- Không đụng `userPortfolioKeys`, không đổi hooks cũ.

## Verification

```bash
bun run typecheck
bun run lint
```

- Typecheck xanh: return type inferred thành `UseMutationResult<AxiosResponse<Blob>, Error, void>`.
- Lint xanh: sonner `toast` import, không `any`, không unused.
- Đọc thủ công: logic filename parse + fallback rõ ràng; anchor cleanup đầy đủ.

## Exit criterion

Hook export từ module; typecheck + lint pass; có thể `import { useExportUserPortfolios } from '.../useUserPortfolios'` từ page (task 03).

## Gotchas

- `response.headers` ở axios: key luôn lowercase → dùng `'content-disposition'`.
- Regex `filename` phải handle cả `filename="..."` và `filename=...` (optional quotes).
- `document.body.appendChild(link)` rồi `click()` là pattern tương thích cross-browser cho programmatic download — không rút gọn thành `link.click()` không-append (Firefox fail trước đây).
- `toast.success` / `toast.error` dùng đúng convention sonner — không `console.log`.

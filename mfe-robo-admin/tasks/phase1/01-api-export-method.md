# Task 01 — Add `exportPortfolios` API method

**Depends on**: —
**Blocks**: 02, 03, 04

## Goal

Trong `userPortfoliosApi` có một method gọi `GET /v1/portfolios/export` trả về **full Axios response** với `data: Blob`. Response type phải là full response (không phải chỉ `data`) để consumer đọc được `Content-Disposition` header nếu cần filename từ backend.

## Context cần đọc trước khi code

1. [src/features/portfolio-management/apis/user-portfolios.ts](../../src/features/portfolio-management/apis/user-portfolios.ts) — file sẽ sửa. Quan sát shape hiện tại: object literal `userPortfoliosApi` với các method trả `apiManager.get<T>(...)` (wrapper trả `response.data`).
2. [src/features/user-management/apis/users.ts](../../src/features/user-management/apis/users.ts) line 44 — pattern mẫu. Chú ý cách nó dùng `apiManager.getInstance().get(...)` thay vì `apiManager.get<T>(...)` để giữ full response.
3. [src/core/api/apiManager.ts](../../src/core/api/apiManager.ts) — đặc biệt lưu ý:
   - `getInstance()` trả raw `AxiosInstance`.
   - Request interceptor **không** inject `companyId` trên GET (chỉ POST/PUT/PATCH) → yên tâm dùng trên endpoint export.
   - Response interceptor handle 401 auto-refresh → nhận được từ raw instance.

## Actions

1. Mở file `apis/user-portfolios.ts`.
2. Import `AxiosResponse` từ `axios` (kiểu `type`, nhớ repo bật `verbatimModuleSyntax` → dùng `import type`).
3. Trong object `userPortfoliosApi`, thêm method mới (tên đề xuất: `exportAll`). Ký chính: không argument, return `Promise<AxiosResponse<Blob>>`.
4. Bên trong method: gọi `apiManager.getInstance().get<Blob>(...)` với:
   - path: `${BASE_URL}/export` (tận dụng constant `BASE_URL = '/v1/portfolios'` đã có)
   - config: `{ responseType: 'blob' }`
5. Không throw custom error, không wrap try/catch — để interceptor xử lý 401 và axios reject cho error tự nhiên.

## Không được làm

- ❌ Không dùng `apiManager.get<Blob>(...)` wrapper — nó strip `response` chỉ còn `data`, mất header.
- ❌ Không thêm query params (endpoint không nhận, thêm vào sẽ gây confusion).
- ❌ Không tự tạo Blob ở đây — để raw axios Blob, hook sẽ xử lý download side-effect.
- ❌ Không set `Content-Type` request header (GET không body).

## Deliverable

- Diff gọn vào `apis/user-portfolios.ts`: thêm 1 import type + 1 method mới trong object `userPortfoliosApi`.
- Không đổi các method hiện có.

## Verification

```bash
bun run typecheck    # tsc --noEmit
bun run lint         # eslint, max-warnings=0
```

- Typecheck xanh — signature method trả đúng `Promise<AxiosResponse<Blob>>`.
- Lint xanh — không dư import, không `any`.
- Tự kiểm: mở `apis/user-portfolios.ts`, đọc lại method mới — có thể giải thích cho người khác vì sao dùng `getInstance()` thay vì `get<T>()` wrapper (lý do: cần full response object để đọc headers).

## Exit criterion

Typecheck + lint đều pass. Method tồn tại trong object `userPortfoliosApi` với đúng signature `(): Promise<AxiosResponse<Blob>>`.

## Gotchas

- `verbatimModuleSyntax` bật → `AxiosResponse` là type-only, phải `import type { AxiosResponse } from 'axios'`.
- Nếu lint báo "prefer named export / unused import" thì dọn import, không disable rule.
- Không đổi `BASE_URL` hiện tại — dùng lại.

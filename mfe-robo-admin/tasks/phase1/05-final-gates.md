# Task 05 — Final gates

**Depends on**: 01, 02, 03, 04

## Goal

Confirm toàn bộ feature không phá build/test/type/lint; sẵn sàng commit + open PR.

## Actions

Chạy tuần tự (mỗi lệnh phải pass mới qua lệnh sau):

```bash
bun run typecheck
bun run lint
bun run test
bun run build
```

Nếu lệnh nào fail:

1. Đọc lỗi kỹ, quay về task tương ứng (01-04) sửa.
2. Không hạ threshold coverage, không `--no-verify`, không disable lint rule để pass.
3. Re-run từ lệnh fail.

Optional (khuyến nghị):

```bash
bun run knip            # check unused exports — hook/method mới phải có consumer
bun run format:check    # prettier nhất quán
```

## Manual smoke test lần cuối

Lặp lại quick version của task 03 verification:

1. `bun run dev`, login, vào `/user-portfolios`.
2. Click Export → file .xlsx tải về, mở được, đúng columns.
3. DevTools Network confirm 200 với XLSX MIME.

## Deliverable

- Không file mới ở task này.
- 4 lệnh chính đều xanh.
- Smoke test manual pass.

## Exit criterion

- `bun run typecheck && bun run lint && bun run test && bun run build` → tất cả exit code 0.
- Working tree sạch (trừ các file feature đã thay đổi theo task 01-04).
- Feature-level Acceptance Criteria trong [00-export-user-portfolios-xlsx.md](./00-export-user-portfolios-xlsx.md) đều tick được.

## Sau khi pass

- Commit theo conventional commits (repo bắt commitlint). Gợi ý message:
  ```
  feat(user-portfolios): add XLSX export button
  ```
- **Quan trọng**: không thêm trailer `Generated with [Claude Code]` hoặc `Co-Authored-By: Claude` — commitlint rule `no-claude-footer` sẽ reject (xem CLAUDE.md).
- Push + open PR; PR description điểm lại Acceptance Criteria.

## Gotchas

- Pre-commit husky hook chạy `bun lint-staged --concurrent false` → sẽ lint/format staged files lần nữa. Nếu fail ở đây mà local đã xanh → khả năng file không staged / có file mới chưa `git add`.
- `bun run build` có thể nặng hơn `typecheck` vì bundler. Nếu fail mà `typecheck` xanh → thường là import path sai alias hoặc dynamic import gãy.
- Nếu `knip` báo hook/method mới unused → kiểm tra lại task 03 đã import đúng chưa.

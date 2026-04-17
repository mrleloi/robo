# Task 03 — Worker Thread: XLSX Builder

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Core / Application (scoped utility)
**Depends on**: Nothing (standalone file, only needs to know data shape from [00-export-xlsx.md](./00-export-xlsx.md))
**Impact on other modules**: None — standalone file, does NOT import NestJS

---

## Goal

Create a Worker Thread file that builds an XLSX from plain data. This file is **completely isolated** — runs on a separate V8 isolate, has no dependency on NestJS/TypeORM.

---

## Read first (required)

1. **[00-export-xlsx.md](./00-export-xlsx.md) → Section 3.3** → see data mapping: 6 columns, column headers, format rules
2. **Node.js `worker_threads` API**:
   - `parentPort` — communication channel back to main thread
   - `workerData` — data received from main thread when spawned
   - `postMessage(value, transferList)` — send result back, use `transferList` for zero-copy buffer transfer
3. **ExcelJS API** (already installed `^4.4.0` in the project):
   - `new ExcelJS.Workbook()`
   - `workbook.addWorksheet('name')`
   - `worksheet.columns = [{ header, key, width }]`
   - `worksheet.addRow({ key: value })`
   - `workbook.xlsx.writeBuffer()` → Promise<ArrayBuffer>
4. **No need to read other project code** — this file is self-contained

---

## What to create

### File: `src/core/application/portfolio/queries/export-portfolios/xlsx-builder.worker.ts`

**Input** (via `workerData`):
```typescript
{
  rows: Array<{
    portfolioId: string;
    assignedUser: string;
    status: string;        // raw: 'active', 'draft', etc.
    isPrimary: boolean;
    riskLevel: string;     // 'HIGH', 'MEDIUM', 'LOW'
    createdAt: string;     // ISO string
  }>
}
```

**Output** (via `parentPort.postMessage`):
- `ArrayBuffer` — XLSX binary data

**Logic**:
1. Import `worker_threads` + `exceljs`
2. Read `workerData.rows`
3. Create Workbook + Worksheet named "Portfolios"
4. Define columns (6 columns):
   - Portfolio ID (width: 18)
   - Assigned User (width: 25)
   - Status (width: 14)
   - Primary (width: 10)
   - Risk Level (width: 14)
   - Created Date (width: 14)
5. Optional: Style header row (bold, background color) — nice to have
6. Add data rows with formatting:
   - `status` → capitalize first letter (e.g. `active` → `Active`)
   - `isPrimary` → `'Yes'` / `'No'`
   - `createdAt` → `YYYY-MM-DD` (trim ISO string or format)
   - `riskLevel` → keep as-is (`HIGH` / `MEDIUM` / `LOW`)
   - `portfolioId`, `assignedUser` → keep as-is
7. `writeBuffer()` → `parentPort.postMessage(buffer, [buffer])`
8. Wrap in try/catch — on error → `parentPort.postMessage({ error: message })`

---

## Constraints

- **DO NOT import** any module from the project (NestJS, TypeORM, domain, etc.)
- **ONLY import**: `worker_threads`, `exceljs` (and standard Node.js modules if needed)
- File must run standalone — anyone reading it should understand everything without additional context
- Input is **plain JSON objects** (serialized from main thread via structured clone)
- No DB access, no filesystem access, no env var access
- Error handling: catch all → postMessage error back to main thread (do not crash silently)

---

## Note on TypeScript + Worker

- The `.ts` file will be compiled by NestJS to `.js` in `dist/`
- The handler in task 04 will reference the path to the compiled `.js` file
- Ensure the file does not use path aliases (`@core/`, `@shared/`) — worker runs outside NestJS module resolution
- Import exceljs via `require('exceljs')` or dynamic import if needed for compatibility

---

## Done criteria

- [ ] File `xlsx-builder.worker.ts` exists at the correct path
- [ ] File does NOT import anything from the project
- [ ] File receives `workerData.rows` → builds XLSX → postMessage buffer
- [ ] XLSX output has a sheet "Portfolios" with 6 columns and correct headers
- [ ] Data formatting is correct: Status capitalized, Primary Yes/No, Created Date YYYY-MM-DD
- [ ] Error handling: catch → postMessage error (no silent crashes)

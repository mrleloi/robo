# Task 04 — Query + Handler (ExportPortfolios)

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Core / Application
**Depends on**: [01-port-types-error.md](./01-port-types-error.md), [03-xlsx-worker.md](./03-xlsx-worker.md)
**Impact on other modules**: None — creates a new folder, does not modify any existing handlers

---

## Goal

Create the Query class + Handler to orchestrate: fetch data → validate max rows → offload XLSX build to Worker Thread → return Buffer + filename.

---

## Read first (required)

1. **[CLAUDE.md](../../CLAUDE.md)** → see "Adding a New Feature" section + CQRS flow convention
2. **Existing query pattern** — read the ENTIRE folder:
   - **[get-all-portfolios/](../../src/core/application/portfolio/queries/get-all-portfolios/)** → see the 3-file structure:
     - `get-all-portfolios.query.ts` — Query class (constructor params)
     - `get-all-portfolios.handler.ts` — Handler class (`@QueryHandler`, `@Inject(PORTFOLIO_REPOSITORY)`, `implements IQueryHandler<Query, Result>`)
     - `index.ts` — barrel export
   - Note: Handler injects port via **Symbol token** (`PORTFOLIO_REPOSITORY`), not the class directly
3. **[injection-tokens.ts](../../src/shared/constants/injection-tokens.ts)** → see `PORTFOLIO_REPOSITORY` token
4. **Worker file** created in task 03 → understand its input/output contract:
   - Input: `workerData.rows` (plain objects)
   - Output: `ArrayBuffer` via `parentPort.postMessage`
5. **Node.js `worker_threads` API** → `new Worker(path, { workerData })`, `.on('message')`, `.on('error')`
6. **Error class** from task 01 → `ExportLimitExceededError`

---

## What to create

### Folder: `src/core/application/portfolio/queries/export-portfolios/`

#### 1. `export-portfolios.query.ts`

Query class — constructor accepts filter fields (same as `GetAllPortfoliosQuery` but **WITHOUT `page`/`limit`**):
- `search?: string`
- `riskLevel?: string`
- `companyId?: string`
- `status?: string`
- `userId?: string`
- `sortBy?: string` (default `'createdAt'`)
- `sortOrder?: 'ASC' | 'DESC'` (default `'DESC'`)

All fields should be `public readonly` constructor parameters.

#### 2. `export-portfolios.result.ts`

```typescript
export interface ExportPortfoliosResult {
  buffer: Buffer;
  filename: string;
}
```

#### 3. `export-portfolios.handler.ts`

**Class**: `ExportPortfoliosHandler`
**Decorators**: `@Injectable()`, `@QueryHandler(ExportPortfoliosQuery)`
**Implements**: `IQueryHandler<ExportPortfoliosQuery, ExportPortfoliosResult>`

**Constructor inject**:
- `@Inject(PORTFOLIO_REPOSITORY) private readonly portfolioRepository: PortfolioPort`

**`execute(query)` method** — flow:

1. **Fetch data** (non-blocking I/O):
   ```
   const rows = await this.portfolioRepository.findAllForExport({
     search, riskLevel, companyId, status, userId, sortBy, sortOrder
   });
   ```

2. **Validate max rows**:
   - Read `MAX_EXPORT_ROWS` from env `PORTFOLIO_EXPORT_MAX_ROWS` (default 10000)
   - If `rows.length > MAX_EXPORT_ROWS` → throw `ExportLimitExceededError(rows.length, MAX_EXPORT_ROWS)`

3. **Offload XLSX build to Worker Thread**:
   - Call private method `buildXlsxInWorker(rows)` → `Promise<Buffer>`
   - This method spawns a Worker, sends `{ rows }`, awaits message (buffer), terminates the worker

4. **Generate filename**: `portfolios_export_YYYY-MM-DD_HHmm.xlsx`
   - Use basic JS `Date` methods or a helper for formatting

5. **Audit log** (nice to have):
   - Log: filters applied + total rows + exportedAt
   - Use `Logger` or console — keep it simple for demo
   - **DO NOT log payload content** (privacy)

6. **Return**: `{ buffer, filename }`

**Private method `buildXlsxInWorker(rows)`**:
```typescript
private buildXlsxInWorker(rows: PortfolioExportRow[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const workerPath = path.join(__dirname, 'xlsx-builder.worker.js');
    const worker = new Worker(workerPath, { workerData: { rows } });

    worker.on('message', (result) => {
      if (result?.error) {
        reject(new Error(result.error));
      } else {
        resolve(Buffer.from(result));
      }
      worker.terminate();
    });

    worker.on('error', (err) => {
      reject(err);
      worker.terminate();
    });
  });
}
```

**Note on `__dirname` and worker path**:
- When compiled, `__dirname` points to `dist/core/application/portfolio/queries/export-portfolios/`
- The compiled worker file `xlsx-builder.worker.js` will be in the same folder
- `path.join(__dirname, 'xlsx-builder.worker.js')` is correct for production
- Dev mode (ts-node): may need `.ts` extension — test both

#### 4. `index.ts`

Barrel export: query, handler, result type.

---

## Constraints

- **DO NOT modify** any existing handler or query
- Handler **DOES NOT import ExcelJS** — only the Worker imports ExcelJS
- Worker path resolution must work in both dev and production builds
- Keep worker spawn/cleanup in the private `buildXlsxInWorker` method
- Worker MUST be terminated after receiving the result (prevent leaks)

---

## Done criteria

- [ ] `ExportPortfoliosQuery` class exists with filter params
- [ ] `ExportPortfoliosResult` type exists
- [ ] `ExportPortfoliosHandler` implements `IQueryHandler`, injects the correct token
- [ ] Handler flow: fetch → validate → spawn worker → return buffer
- [ ] Worker is terminated after completion
- [ ] `MAX_EXPORT_ROWS` check works → throws `ExportLimitExceededError`
- [ ] TypeScript compiles successfully

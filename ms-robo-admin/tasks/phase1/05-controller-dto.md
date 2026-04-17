# Task 05 — DTO, Controller Route & Module Wiring

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Presentation / HTTP
**Depends on**: [04-handler.md](./04-handler.md) (handler + result type)
**Impact on other modules**: None — adds a new route + registers handler

---

## Goal

Create the DTO for query params, add the export route to the controller, and wire the handler into the module. After this task the endpoint works end-to-end.

---

## Read first (required)

1. **[query-all-portfolios.dto.ts](../../src/presentation/http/portfolio/dto/query-all-portfolios.dto.ts)** → read the ENTIRE file:
   - See filter fields, `@ApiPropertyOptional` decorators, `@IsOptional()`, `@IsString()`, `@IsEnum()`
   - Note: it extends `QueryMyPortfoliosDto` → **DO NOT follow this pattern** for the export DTO — use composition (copy fields) instead of extends, to avoid inheriting `page`/`limit`
2. **[query-my-portfolios.dto.ts](../../src/presentation/http/portfolio/dto/query-my-portfolios.dto.ts)** → see pagination fields (`page`, `limit`) + sort fields → export DTO needs sort but **WITHOUT pagination**
3. **[portfolio.controller.ts](../../src/presentation/http/portfolio/controllers/portfolio.controller.ts)** → read the ENTIRE file:
   - See constructor: `CommandBus`, `QueryBus`
   - See route ordering: `@Get()` (line 83), `@Get('my-portfolios')` (line 120), `@Get(':id')` (line 167)
   - **CRITICAL**: Route `@Get('export')` must be placed **BEFORE `@Get(':id')`** — if after, NestJS will match `'export'` as the `:id` param
   - See Swagger decorator patterns
4. **[files.controller.ts](../../src/presentation/http/files/controllers/files.controller.ts)** → see the pattern:
   - `@Res({ passthrough: true }) res: Response` → allows setting headers while still returning a value
   - `res.set({ 'Content-Type': ..., 'Content-Disposition': ... })`
   - `return new StreamableFile(buffer)`
5. **[instrument.controller.ts](../../src/presentation/http/instrument/controllers/instrument.controller.ts)** → see `exportInstruments` method (line ~172):
   - Export pattern: `@Get('export')` before `@Get(':id')`
   - `@ApiProduces(...)`, `@Res() res: Response`
   - Compare: instrument uses `res.send()` (no passthrough); portfolio will use `StreamableFile` (passthrough)
6. **[portfolio.module.ts](../../src/presentation/modules/portfolio.module.ts)** → see `QueryHandlers` array, registration pattern
7. **[dto/index.ts](../../src/presentation/http/portfolio/dto/index.ts)** → see barrel export pattern
8. **[permissions.ts](../../src/shared/constants/permissions.ts)** → verify `REPORTS_EXPORT` exists

---

## What to create

### 1. `ExportPortfoliosQueryDto`

File: `src/presentation/http/portfolio/dto/export-portfolios-query.dto.ts`

**Copy (DO NOT extend)** filter + sort fields from `QueryAllPortfoliosDto` + `QueryMyPortfoliosDto`:
- `search?: string` — `@IsOptional()`, `@IsString()`
- `riskLevel?: string` — `@IsOptional()`, `@IsString()`
- `companyId?: string` — `@IsOptional()`, `@IsString()`
- `status?: PortfolioStatus` — `@IsOptional()`, `@IsEnum(PortfolioStatus)`
- `userId?: string` — `@IsOptional()`, `@IsString()`
- `sortBy?: string` — `@IsOptional()`, `@IsString()`
- `sortOrder?: 'ASC' | 'DESC'` — `@IsOptional()`, `@IsString()`

All fields with `@ApiPropertyOptional(...)` Swagger decorators.

**NO `page` or `limit` fields.**

### 2. Route handler `exportPortfolios` in `PortfolioController`

**Position**: Place the method **BEFORE** `getPortfolioById` (`@Get(':id')`) in the controller.

```
@ApiOperation({
  summary: 'Export portfolios to XLSX',
  description: 'Export portfolio data as Excel file. Requires reports:export permission.',
})
@ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
@ApiOkResponse({ description: 'XLSX file download' })
@ApiForbiddenResponse({ description: 'Missing reports:export permission' })
@UseGuards(PermissionGuard)
@RequirePermission(Permissions.REPORTS_EXPORT)
@Get('export')
@HttpCode(HttpStatus.OK)
async exportPortfolios(
  @Query() query: ExportPortfoliosQueryDto,
  @Res({ passthrough: true }) res: Response,
): Promise<StreamableFile>
```

**Imports to add** (at the top of the file):
- `StreamableFile` from `@nestjs/common`
- `Res` from `@nestjs/common` (already has `Request`, add `Res`)
- `Response` from `express`
- `ExportPortfoliosQuery` from the query module
- `ExportPortfoliosQueryDto` from dto

### 3. Module wiring

In `portfolio.module.ts`:
- Import `ExportPortfoliosHandler`
- Add to the `QueryHandlers` array

### 4. Update barrel exports

- `dto/index.ts` → export `ExportPortfoliosQueryDto`

---

## Constraints

- **DO NOT modify** any existing route handler — only **add new**
- **DO NOT change** the constructor of `PortfolioController`
- **DO NOT change** module imports/exports beyond adding the handler to the providers array
- Route `@Get('export')` **MUST be placed before** `@Get(':id')` in the source code
- Use `@Res({ passthrough: true })` — NOT `@Res()` alone (that would bypass NestJS response handling)

---

## Done criteria

- [ ] `ExportPortfoliosQueryDto` exists with filter + sort fields, no page/limit
- [ ] Route `@Get('export')` exists in the controller, placed before `@Get(':id')`
- [ ] Route has guards: `PermissionGuard` + `RequirePermission(REPORTS_EXPORT)`
- [ ] Response headers are correct: Content-Type xlsx, Content-Disposition attachment
- [ ] Returns `StreamableFile` (not `res.send()`)
- [ ] `ExportPortfoliosHandler` registered in `portfolio.module.ts`
- [ ] TypeScript compiles successfully
- [ ] Swagger displays the new endpoint

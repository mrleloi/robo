# Task 01 — Port Method, Types & Domain Error

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Core (Application + Domain)
**Depends on**: Nothing — this is the first task
**Impact on other modules**: None — only adds new code

---

## Goal

Define the "contract" for the export feature: port method, types, and domain error. Subsequent tasks (repository, handler) will implement/use this contract.

---

## Read first (required)

Before writing any code, **you must read** the following files to understand conventions:

1. **[CLAUDE.md](../../CLAUDE.md)** → architecture overview, layer structure, exception conventions
2. **[portfolio.port.ts](../../src/core/application/portfolio-request/ports/portfolio.port.ts)** → read the ENTIRE file:
   - See how `PortfolioPort` interface is defined (line ~121)
   - See type patterns: `AdminPortfolioPaginationOptions`, `PaginatedPortfolioResult`, `PortfolioWithRequestStatus`
   - See how types are exported from `ports/index.ts`
3. **[ports/index.ts](../../src/core/application/portfolio-request/ports/)** → see barrel export pattern
4. **Domain errors pattern** — read an existing error file in `src/core/domain/portfolio/errors/` → see how they extend `DomainException`, constructor pattern
5. **[domain.exception.ts](../../src/shared/exceptions/domain.exception.ts)** → base class
6. **[domain-exception.filter.ts](../../src/presentation/http/shared/filters/domain-exception.filter.ts)** → see `domainExceptionStatusMap` (line ~68) → understand how errors are registered to HTTP status codes

---

## What to create

### 1. Types — in the ports layer

Create types (can be inline in `portfolio.port.ts` or a separate file depending on current convention):

**`PortfolioExportFilters`** — filter shape for export (same as `AdminPortfolioPaginationOptions` but **WITHOUT** `page` and `limit`):
- `search?: string`
- `riskLevel?: string`
- `companyId?: string`
- `status?: string`
- `userId?: string`
- `sortBy?: string`
- `sortOrder?: 'ASC' | 'DESC'`

**`PortfolioExportRow`** — flat shape returned from the repository:
- `portfolioId: string`
- `assignedUser: string`
- `userId: string`
- `status: string`
- `isPrimary: boolean`
- `riskLevel: string`
- `createdAt: Date | string`

### 2. Port method — add to `PortfolioPort` interface

```
findAllForExport(filters: PortfolioExportFilters): Promise<PortfolioExportRow[]>
```

**ONLY ADD** the new method. Do not modify or remove any existing methods.

### 3. Domain error — `ExportLimitExceededError`

Create a new file in `src/core/domain/portfolio/errors/`:
- Extends `DomainException`
- Constructor accepts `actualCount: number` and `maxAllowed: number`
- Message format: `"Export limit exceeded: ${actualCount} rows exceeds maximum of ${maxAllowed}. Please narrow your filters."`

### 4. Register error → HTTP 400

In `domain-exception.filter.ts`, add to `domainExceptionStatusMap`:
```
[ExportLimitExceededError.name, HttpStatus.BAD_REQUEST]
```

Add the corresponding import at the top of the file.

### 5. Update barrel exports

Ensure new types and error are exported from their respective `index.ts` files.

---

## Constraints

- **DO NOT** modify the signature of any existing method or type
- **DO NOT** modify any existing business logic
- Only **add new**: types, 1 method in interface, 1 error class, 1 line in the map
- After this task: `PortfolioRelationalRepository` will have a TypeScript error for not implementing `findAllForExport` — that is expected, task 02 will fix it

---

## Done criteria

- [ ] `PortfolioExportFilters` type exists and is exported
- [ ] `PortfolioExportRow` type exists and is exported
- [ ] `PortfolioPort.findAllForExport` method exists in the interface
- [ ] `ExportLimitExceededError` class exists, extends `DomainException`
- [ ] Error registered in `domainExceptionStatusMap` → 400
- [ ] TypeScript compiles successfully (except repository not yet implementing the new method)

# Task 02 — Repository: findAllForExport

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Infrastructure / Persistence
**Depends on**: [01-port-types-error.md](./01-port-types-error.md) (types + port method)
**Impact on other modules**: None — adds a new method to an existing class

---

## Goal

Implement `findAllForExport` in `PortfolioRelationalRepository` — returns a flat `PortfolioExportRow[]` without pagination.

---

## Read first (required)

1. **[portfolio.repository.ts](../../src/infrastructure/persistence/repositories/portfolio-request/portfolio.repository.ts)** → read the ENTIRE file, especially:
   - Method `findAllPaginated()` (line ~257-350) — **this is the template**:
     - Query builder: `createQueryBuilder('portfolio')` + `leftJoin('users', 'u', ...)`
     - Select pattern: `portfolio.id`, `portfolio.name`, etc. + `addSelect(CONCAT(...))`
     - Filter: `andWhere('portfolio.deletedAt IS NULL')`, `andWhere('portfolio.createdBy IS NOT NULL')`
     - Search: `ILIKE` on `portfolio.name` + `CONCAT(u.firstName, u.lastName)`
     - Sort: `sortColumnMap` pattern
     - Pagination: `.skip().take()` — **REMOVE THIS**
     - Raw result mapping: `getRawMany()` → map `row.portfolio_id` etc.
   - Understand TypeORM raw column naming convention: `portfolio.riskLevel` → `portfolio_risk_level` in raw results
2. **[portfolio.port.ts](../../src/core/application/portfolio-request/ports/portfolio.port.ts)** → see `PortfolioExportRow` type + `PortfolioExportFilters` type (created in task 01)

---

## What to create

### Method `findAllForExport` in `PortfolioRelationalRepository`

Implement the port method declared in task 01. Logic:

1. **Query builder** — copy pattern from `findAllPaginated`:
   - Same `createQueryBuilder('portfolio')`
   - Same `leftJoin('users', 'u', 'u.id = portfolio.user_id')`
   - Same base where: `deletedAt IS NULL`, `createdBy IS NOT NULL`
2. **Select** — only select fields needed for export (minimal):
   - `portfolio.id`
   - `portfolio.status`
   - `portfolio.isPrimary`
   - `portfolio.riskLevel`
   - `portfolio.userId`
   - `portfolio.createdAt`
   - `CONCAT(u."firstName", ' ', u."lastName")` as userName
3. **Filters** — same logic as `findAllPaginated`:
   - `search` → ILIKE on portfolio.name + user full name
   - `riskLevel` → exact match
   - `companyId` → exact match
   - `status` → exact match
   - `userId` → exact match
4. **Sort** — same `sortColumnMap` + `orderBy` pattern
5. **NO pagination** — no `.skip()`, no `.take()`
6. **Return** — `getRawMany()` → map to `PortfolioExportRow[]` (flat shape):
   ```
   portfolioId: row.portfolio_id
   assignedUser: row.userName ?? ''
   userId: row.portfolio_user_id
   status: row.portfolio_status
   isPrimary: row.portfolio_is_primary
   riskLevel: row.portfolio_risk_level
   createdAt: row.portfolio_created_at
   ```

---

## Constraints

- **DO NOT modify `findAllPaginated`** — keep it 100% unchanged
- If filter logic is heavily duplicated → MAY extract a private `applyFilters(qb, filters)` method shared between both, but this is **optional** — keep it simple for demo
- New method must satisfy TypeScript type-checking against the `PortfolioPort` interface

---

## Done criteria

- [ ] `findAllForExport` method exists in the repository
- [ ] TypeScript compiles successfully (repository fully implements port interface)
- [ ] Method applies correct filters (search, riskLevel, companyId, status, userId)
- [ ] Method applies correct sorting
- [ ] Method does NOT apply pagination
- [ ] Return type is `PortfolioExportRow[]` (flat, not nested)

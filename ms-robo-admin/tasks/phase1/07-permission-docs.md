# Task 07 — Permission Seed & Swagger Docs

**Parent**: [00-export-xlsx.md](./00-export-xlsx.md)
**Layer**: Infrastructure (Seed) + Presentation (Docs)
**Depends on**: [05-controller-dto.md](./05-controller-dto.md) (controller already has Swagger decorators)
**Impact on other modules**: None

---

## Goal

Verify that the `reports:export` permission is properly seeded in the DB for the required roles. Verify Swagger docs display the new endpoint correctly.

---

## Read first (required)

1. **[permissions.ts](../../src/shared/constants/permissions.ts)** → verify `REPORTS_EXPORT: 'reports:export'` exists
2. **`src/infrastructure/persistence/seeds/`** → explore the folder:
   - Find the permissions seed file
   - Find the role-permission assignment seed file
   - See conventions: how seed data is structured, how permissions are assigned to roles
3. **Roles that need the permission**:
   - `SystemAdministrator`
   - `BackOfficeUser`
   - `Staff` (or `TradingRepresentative` — verify in the seed)
4. **Swagger** — after starting local dev (`bun run start:dev`):
   - Open Swagger UI → verify endpoint `GET /v1/portfolios/export` is displayed
   - Verify query params are fully listed
   - Verify response type is correctly described (XLSX file)

---

## What to do

### 1. Verify permission seed

**Check**:
- [ ] `reports:export` permission exists in the seed data
- [ ] Permission is assigned to roles: `SystemAdministrator`, `BackOfficeUser`, `Staff`

**If missing**:
- Add the permission entry to the appropriate seed file
- Add the role-permission assignment
- Run `bun run seed:run` to verify

**If already present**: Confirm and move on.

### 2. Verify Swagger

After all tasks 01-05 are implemented:
- Start the dev server: `bun run start:dev`
- Open Swagger UI (typically at `/api` or `/docs`)
- Verify:
  - [ ] Endpoint `GET /v1/portfolios/export` is displayed under the "Portfolios" tag
  - [ ] Query params are displayed correctly (search, riskLevel, companyId, status, userId, sortBy, sortOrder)
  - [ ] Response describes XLSX file download
  - [ ] Auth: `@ApiBearerAuth()` shows lock icon

---

## Constraints

- **DO NOT** modify permission seeds for any role other than the 3 required ones
- **DO NOT** delete or modify any existing permissions
- Only add if not already present

---

## Done criteria

- [ ] `reports:export` permission exists in the DB (via seed)
- [ ] Permission is assigned to the correct roles
- [ ] Swagger displays the new endpoint with all params
- [ ] Manual test: admin user can hit the endpoint → receives an XLSX file

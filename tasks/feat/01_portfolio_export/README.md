# Feature: Portfolio Export Report

> **Client request**: "Report -> Show all of Portfolios -> has one button for export"
> **Date**: 2026-04-02
> **Status**: Phase 1 (portfolio-level export) implemented but has gaps — see `verification-phase1.md`. Phase 2 (holdings & target allocations) designed in `phase2-design-allocations.md`, awaiting client answers on §6 open questions.

## Reading order (2026-04-14 update)
1. `client-reply.md` — round-1 Yes/No questions we sent.
2. `client-answer.txt` — round-1 client answers (extended columns + tightened access).
3. `verification-phase1.md` — audit of the shipped first button vs. the round-1 answer; includes confidence matrix + implementation plan (§8).
4. `phase2-design-allocations.md` — design for the second button; confidence matrix + implementation plan (§10).
5. `implementation-plan.md` — combined 5-day build plan (both buttons, both repos, tests, rollback).
6. `client-reply-2.md` — round-2 Yes/No questions for the remaining 4 unclear items; ready to send to the client.

---

## 1. Codebase Investigation Results

### ✅ What Already EXISTS

| What | Where | Status |
|---|---|---|
| **Reports page** (UI shell) | `mfe-robo-admin/features/reports/` | ⚠️ **Scaffold only** — no real data, no API connected |
| "Portfolio Performance" report type | `report.types.ts` line 18 | ⚠️ Defined as a card, clicking shows **empty table** |
| "Export CSV" button on reports | `ReportViewerPage.tsx` line 50 | ⚠️ **Button exists but does nothing** — not wired |
| **Portfolio list page** | `mfe-robo-admin/features/portfolio-management/` | ✅ **Fully functional** — lists all portfolios with filters |
| Backend `GET /v1/portfolios` | `ms-robo-admin` PortfolioController | ✅ **Fully functional** — paginated, filterable |
| Export pattern (Users) | `GET /v1/users/export` → CSV/JSON | ✅ Existing pattern to copy |
| Export pattern (Instruments) | `GET /v1/instruments/export` → CSV/JSON | ✅ Existing pattern to copy |
| `exceljs` dependency | `mfe-robo-admin/package.json` | ✅ Already installed, not used yet |

### ❌ What DOESN'T Exist Yet

| What | Notes |
|---|---|
| Backend `GET /v1/portfolios/export` | Needs new CQRS Query + Handler |
| Export button on Portfolio List page | No download button on `UserPortfolioListPage.tsx` |
| Reports page connected to real data | Reports page is non-functional scaffold |

---

## 2. Existing Code References

### Frontend — Admin Portfolio List
```
mfe-robo-admin/src/features/portfolio-management/
├── apis/
│   └── user-portfolios.ts          # API: GET /v1/portfolios (paginated)
├── hooks/
│   └── useUserPortfolios.ts        # React Query hook
├── pages/
│   └── UserPortfolioListPage.tsx   # Full list page with DataTable
├── types/
│   └── user-portfolio.types.ts     # UserPortfolio interface
└── components/
```

### Portfolio Data Fields Currently Available
```typescript
interface UserPortfolio {
  id: string;               // e.g., "PTF-00000001"
  name: string | null;
  description: string | null;
  riskLevel: string;         // Conservative, Balanced, Aggressive, etc.
  status?: string;           // draft, active, rebalancing, closed
  isPrimary?: boolean;
  companyId?: string;
  userName?: string;         // Assigned user's name
  userId?: string;
  details?: PortfolioTemplateDetail[];  // Fund allocations
  createdAt: string;
  updatedAt: string | null;
}
```

### Backend — Portfolio Controller Endpoints
```
GET  /v1/portfolios              # List all (paginated, filterable)
GET  /v1/portfolios/:id          # Get single
PATCH /v1/portfolios/:id         # Update
DELETE /v1/portfolios/:id        # Soft delete
```
**No export endpoint exists** — unlike Users (`GET /v1/users/export`) and Instruments (`GET /v1/instruments/export`).

### Existing Export Pattern (to copy from)
```
ms-robo-admin/src/
├── core/application/instrument/queries/export-instruments/
│   ├── export-instruments.query.ts
│   ├── export-instruments.handler.ts
│   └── export-instruments.result.ts
├── core/application/identity/queries/export-users/
│   ├── export-users.query.ts
│   ├── export-users.handler.ts
│   └── export-users.result.ts
```

### Frontend — Reports Page (Non-functional scaffold)
```
mfe-robo-admin/src/features/reports/
├── pages/
│   ├── ReportsPage.tsx           # Card grid (5 report types)
│   └── ReportViewerPage.tsx      # DataTable with data={[]} (empty!)
└── types/
    └── report.types.ts           # Report type definitions
```

---

## 3. Possible Interpretations

| Option | Description | Effort | Risk |
|---|---|---|---|
| **A** | Add under Reports section | High (3-5 days) | Reports page is dead scaffold, needs full rebuild |
| **B** | Add Export button to existing User Portfolios page | **Low (1-2 days)** | Lowest risk, page already works |
| **C** | New standalone report page | Medium (2-3 days) | Unnecessary if B suffices |

### Recommendation: **Option B**
- Portfolio list page already works with real data + filters
- Backend API already returns all needed data
- Just add `GET /v1/portfolios/export` endpoint (copy from Users/Instruments pattern)
- Add "Export" button to page header
- Respect current filters when exporting

---

## 4. Effort Estimate (Option B)

| Task | Time |
|---|---|
| Backend: `ExportPortfoliosQuery` + Handler (copy pattern) | 2-3 hours |
| Backend: Add `GET /v1/portfolios/export` to controller | 1 hour |
| Frontend: Add export button + API call + download | 1-2 hours |
| Testing | 1 hour |
| **Total** | **~1 day** |

---

## 5. Files to Create/Modify

### Backend (ms-robo-admin)
```
[NEW] src/core/application/portfolio/queries/export-portfolios/export-portfolios.query.ts
[NEW] src/core/application/portfolio/queries/export-portfolios/export-portfolios.handler.ts
[NEW] src/core/application/portfolio/queries/export-portfolios/export-portfolios.result.ts
[MOD] src/presentation/http/portfolio/controllers/portfolio.controller.ts  (add export endpoint)
[MOD] src/presentation/modules/portfolio.module.ts  (register handler)
```

### Frontend (mfe-robo-admin)
```
[MOD] src/features/portfolio-management/apis/user-portfolios.ts  (add export API call)
[MOD] src/features/portfolio-management/pages/UserPortfolioListPage.tsx  (add Export button)
```

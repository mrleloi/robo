# Repository Spec: mfe-robo-admin (Frontend — Admin Dashboard UI)

> **Version**: 1.4.1 | **Framework**: React 19.2.0 + TypeScript 5.9.3 | **Port**: 5173
> **Role**: Admin dashboard frontend for managing clients, portfolios, approvals, and system configuration.

---

## 1. Overview

| Property | Value |
|---|---|
| Build Tool | Vite 7.1.12 |
| UI Library | HeroUI 3.0.0-beta.8 |
| Styling | Tailwind CSS 4.1.16 |
| State Management | Zustand 5.0.8 + TanStack Query 5.90 |
| Forms | React Hook Form 7.66 + Zod 4.1 |
| Charts | Highcharts 12.4.0, Recharts 3.8.0 |
| Icons | Lucide React 0.554 |
| Test Runner | Vitest 4.0.17 |
| Toast | Sonner 2.0.7 |
| HTTP Client | Axios 1.13.2 |
| API Backend | ms-robo-admin (Port 3002) |

---

## 2. Project Structure

```
src/
├── App.tsx                    # Router configuration (16.4KB — all routes defined here)
├── main.tsx                   # Entry point
├── core/                      # Shared functionality
│   ├── api/apiManager.ts      # Axios singleton with token refresh
│   ├── auth/                  # Auth store, hooks, permissions
│   ├── components/            # DataTable, FormModal, FilterBar, etc.
│   ├── constants/             # Shared constants
│   ├── hooks/                 # Custom shared hooks
│   ├── layouts/               # AppLayout, Header, Sidebar
│   └── utils/                 # Utility functions
├── features/                  # Feature modules (16 features)
│   ├── dashboard/
│   ├── client-management/
│   ├── portfolio-management/
│   ├── portfolio-requests/
│   ├── withdrawal-requests/
│   ├── funding-requests/
│   ├── questionnaires/
│   ├── holdings/
│   ├── instruments/
│   ├── import/
│   ├── reports/
│   ├── user-management/
│   ├── account-groups/
│   ├── organization/
│   ├── system-settings/
│   └── login/
├── constants/                 # Routes, status colors
├── styles/                    # Global CSS
├── assets/                    # Static assets
└── test/                      # Test setup
```

### Feature Module Pattern
Each feature follows:
```
features/{feature-name}/
├── apis/        # API service functions
├── hooks/       # React Query hooks (queries & mutations)
├── components/  # Feature-specific components
├── pages/       # Page components
└── types/       # TypeScript types/interfaces
```

---

## 3. Routes (with Permission Guards)

| Route | Page | Required Permission |
|---|---|---|
| `/login` | Login | Public |
| `/dashboard` | Dashboard with metrics & approvals | Authenticated |
| `/clients` | Client list & detail | `clients:read` |
| `/account-groups` | Account group management | `account-groups:read` |
| `/portfolio-templates` | Model portfolio templates | `portfolio-templates:read` |
| `/user-portfolios` | User portfolio list & detail | `portfolios:read` |
| `/instruments` | Financial instruments | `instruments:read` |
| `/portfolio-requests` | Portfolio request approvals | `portfolio-requests:read` |
| `/withdrawal-requests` | Withdrawal approvals | `withdraw-requests:read` |
| `/funding-requests` | Funding approvals | `funding-requests:read` |
| `/questionnaires` | Questionnaire management | `questionnaires:read` |
| `/holdings` | Holdings overview | `holdings:read` |
| `/import` | Batch data import | `import:read` |
| `/reports` | Report generation | `reports:read` |
| `/user-management` | User & role management | `users:read` |
| `/organization` | Organization settings | `settings:read` |
| `/system-settings` | System configuration | `settings:read` |
| `/roles` | Role management | `roles:read` |

---

## 4. API Integration

### Configuration
- **Base URL**: `VITE_API_BASE_URL` (default: `http://localhost:3002`)
- **Token prefix**: `admin-` (e.g., `admin-accessToken` in localStorage)
- **Auto-injects**: `companyId: COM-00000001` into write requests
- **Auto token refresh**: On 401 response with request queuing

### apiManager.ts Pattern
```typescript
// Axios singleton with interceptors:
// - Request: injects Bearer token + companyId
// - Response: catches 401, queues requests, refreshes token, replays
```

---

## 5. State Management

### Zustand Stores
| Store | Purpose | Persistence |
|---|---|---|
| `useAuthStore` | Authentication state, login/logout, permissions | `admin-auth-storage` (localStorage) |
| `useSidebarStore` | Sidebar open/close state | No |

### TanStack Query Configuration
| Setting | Value |
|---|---|
| Stale time | 5 minutes |
| GC time | 10 minutes |
| Retry | 1 attempt |
| Refetch on window focus | Disabled |

---

## 6. Core Shared Components

Located in `src/core/components/`:

| Component | Purpose |
|---|---|
| **DataTable** | Reusable data table with sorting, pagination, filters |
| **FormModal** | Modal dialog with form integration |
| **FilterBar** | Search & filter bar for list views |
| **AppLayout** | Main layout wrapper (Header + Sidebar + Content) |
| **Header** | Top navigation bar |
| **Sidebar** | Side navigation with permission-based menu items |

---

## 7. 16 Feature Modules (Details)

### Dashboard
- Metrics overview (total clients, portfolios, pending approvals)
- Quick access to pending approvals

### Client Management
- Client list with search/filter/pagination
- Client detail view (profile, accounts, portfolios)
- CRUD operations

### Portfolio Management
- Portfolio list and detail views
- Strategy updates
- Risk level management

### Portfolio Requests
- Request list with status filtering
- Approve/reject workflows
- Pending approvals view

### Withdrawal Requests
- Withdrawal request list
- Approval workflow
- Balance validation

### Funding Requests
- Funding request list
- Approval workflow
- Deposit tracking

### Questionnaires
- Question/answer management
- Risk profile scoring
- Submission viewing

### Holdings
- Holdings overview across accounts
- Current positions display

### Instruments
- Financial instrument catalog
- Pricing information

### Import
- Batch data import (accounts, clients, holdings)
- Import status tracking

### Reports
- Report generation
- Export capabilities (Excel via ExcelJS)

### User Management
- User CRUD
- Role assignment
- Permission management

### Account Groups
- Account group CRUD
- Group membership management

### Organization
- Company settings
- Branch management

### System Settings
- System configuration
- Parameters management

### Login
- Traditional username/password login
- No SSO on admin portal

---

## 8. Environment Variables

| Variable | Dev | UAT | Production |
|---|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3002` | `https://ms-robo-admin.aws001nonprod.uobkayhian.com` | `https://ms-robo-admin.aws001.uobkayhian.com` |

---

## 9. Key Dependencies

| Package | Version | Purpose |
|---|---|---|
| `@heroui/react` | 3.0.0-beta.8 | UI component library |
| `@tanstack/react-query` | 5.90 | Server state management |
| `axios` | 1.13.2 | HTTP client |
| `exceljs` | 4.4.0 | Excel export |
| `highcharts` | 12.4.0 | Data visualization |
| `lucide-react` | 0.554 | Icon library |
| `react-hook-form` | 7.66 | Form management |
| `react-router` | 7.12.0 | Client-side routing |
| `sonner` | 2.0.7 | Toast notifications |
| `zod` | 4.1.12 | Schema validation |
| `zustand` | 5.0.8 | Global state management |

### Dev Dependencies (Notable)
| Package | Purpose |
|---|---|
| `@tailwindcss/vite` | Tailwind CSS 4 Vite plugin |
| `@testing-library/react` | Component testing |
| `msw` | API mocking for tests |
| `vitest` | Test runner |
| `vite-plugin-checker` | TypeScript checking in dev |

---

## 10. Key Scripts

```bash
bun run dev              # Dev server (port 5173)
bun run build            # Production build (vite build)
bun run test             # Vitest tests
bun run test:coverage    # Coverage report
bun run lint             # ESLint
bun run typecheck        # TypeScript type check
bun run format           # Prettier
bun run changeset        # Create changeset
bun run version:bump     # Bump version
```

---

## 11. Build & Deployment

- **Build**: `vite build` → outputs to `dist/`
- **Serving**: Nginx 1.24 (Red Hat UBI8) with SPA routing
- **Port**: 8080 (container)
- **Caching**: Static assets 1 year, HTML never cached
- **Env vars**: Baked at build time via `VITE_` prefix

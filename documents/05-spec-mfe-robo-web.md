# Repository Spec: mfe-robo-web (Frontend — Client Web Portal)

> **Version**: 1.5.2 | **Framework**: React 19.2.0 + TypeScript 5.9.3 | **Port**: 5174
> **Role**: Client-facing web portal for portfolio management, risk profiling, and investment operations.

---

## 1. Overview

| Property | Value |
|---|---|
| Build Tool | Vite 7.1.12 |
| UI Library | HeroUI 3.0.0-beta.8 |
| Styling | Tailwind CSS 4.1.16 |
| State Management | Zustand 5.0.8 + TanStack Query 5.90 |
| Forms | React Hook Form 7.66 + Zod 4.1 |
| Charts | Highcharts 12.4.0 |
| Test Runner | Vitest 3.0.0 |
| HTTP Client | Axios 1.13.2 |
| API Backend | ms-robo-web (Port 3001) |

---

## 2. Project Structure

```
src/
├── App.tsx                    # Router + QueryClient setup (3KB)
├── App.test.tsx               # App tests
├── main.tsx                   # Entry point
├── main.test.tsx              # Entry point tests
├── apis/                      # API client layer (15 files)
│   ├── auth/
│   │   ├── login.ts           # Traditional login
│   │   └── sso.ts             # Keycloak SSO
│   ├── account.ts             # Account operations
│   ├── portfolio.ts           # Portfolio management
│   ├── holdings.ts            # Holdings queries
│   ├── riskProfile.ts         # Risk profile management
│   ├── portfolioRequest.ts    # Portfolio requests
│   ├── fundingRequest.ts      # Funding requests
│   ├── withdrawRequest.ts     # Withdrawal requests
│   └── tr.ts                  # Trading Representative operations
├── components/
│   ├── features/              # Domain feature components
│   │   ├── FundsList.tsx       # Fund catalog display
│   │   ├── PortfolioDonutChart.tsx # Portfolio allocation chart
│   │   ├── changePassword/    # Password change components
│   │   ├── goal/              # Goal wizard components
│   │   └── request/           # Request management components
│   ├── common/                # Shared/reusable components
│   │   ├── PendingConfirmationBanner.tsx
│   │   ├── charts/            # Chart components
│   │   ├── forms/             # Form components
│   │   ├── modals/            # Modal dialogs
│   │   └── tables/            # Table components
│   ├── ClientGate.tsx         # TR client selection gate
│   ├── ClientSelector.tsx     # Client selection dropdown
│   ├── PendingApprovals.tsx   # Pending approval display
│   └── ProtectedRoute.tsx     # Auth route wrapper
├── config/
│   └── keycloak.ts            # Keycloak OIDC configuration
├── hooks/                     # Custom React hooks by domain
│   ├── accounts/
│   ├── auth/
│   ├── fundingRequests/
│   ├── portfolioRequests/
│   ├── profiles/
│   ├── tr/
│   ├── withdrawRequests/
│   ├── useNotification.ts
│   └── useNotification.test.ts
├── layouts/                   # AppLayout, Header, Sidebar, Footer
├── managers/
│   └── apiManager.ts          # Axios singleton with interceptors
├── routes/                    # 15 page components
├── store/                     # Zustand stores (3 stores)
├── types/                     # TypeScript types (8 type files)
├── data/                      # Static data/constants
├── styles/                    # Global CSS
├── test/                      # Test setup
└── utils/
    └── pkce.ts                # PKCE flow utilities
```

---

## 3. Routes (15 Pages)

| Route | Page | Description |
|---|---|---|
| `/login` | Login | Username/password + SSO button |
| `/auth/callback` | SSO Callback | Keycloak OIDC redirect handler |
| `/` | Dashboard | Portfolio overview, holdings, charts |
| `/objective/goal` | Goal Setup | Investment goal selection |
| `/objective/portfolio-strategy` | Strategy Selection | Browse portfolio strategies |
| `/objective/create-profile` | Create Profile | Risk profile questionnaire |
| `/objective/confirm-risk` | Confirm Risk | Review risk assessment |
| `/objective/result` | Result | Investment plan summary |
| `/objective/investment-plan` | Investment Plan | Plan details view |
| `/objective/browse-funds` | Browse Funds | Available fund catalog |
| `/request/withdraw` | Requests | Withdrawal & funding requests |
| `/settings/change_password` | Change Password | Password management |
| `/profile` | Profile | Account profile settings |
| `/open-trading-account` | Open Account | Trading account opening flow (31.6KB — largest page) |

### Page File Sizes (complexity indicator)
| Page | Size | Complexity |
|---|---|---|
| `open-trading-account.tsx` | 31.6KB | Very High (multi-step form) |
| `portfolio-strategy-detail.tsx` | 22.3KB | High |
| `investment-plan.tsx` | 18.9KB | High |
| `browse-funds.tsx` | 14.5KB | Medium-High |
| `dashboard.tsx` | 13.2KB | Medium-High |
| `withdraw.tsx` | 10.8KB | Medium |
| `account-profile.tsx` | 10.5KB | Medium |
| `create-profile.tsx` | 10.8KB | Medium |
| `result.tsx` | 9.2KB | Medium |
| `login.tsx` | 8.9KB | Medium |
| `confirm-risk.tsx` | 8.6KB | Medium |
| `goal.tsx` | 5.1KB | Low |
| `portfolio-strategy.tsx` | 4.5KB | Low |
| `auth-callback.tsx` | 3.3KB | Low |
| `change-password.tsx` | 1.9KB | Low |

---

## 4. Investment Goal Wizard Flow

The client portal features a multi-step investment onboarding wizard:

```
┌──────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Goal    │ →  │ Portfolio Strategy│ →  │  Create Profile  │
│  Setup    │    │   Selection      │    │ (Questionnaire)  │
└──────────┘    └──────────────────┘    └─────────────────┘
                                                │
┌──────────┐    ┌──────────────────┐    ┌───────▼─────────┐
│Investment │ ←  │     Result       │ ←  │  Confirm Risk   │
│   Plan    │    │   (Summary)      │    │  Assessment     │
└──────────┘    └──────────────────┘    └─────────────────┘
       │
       ▼
┌──────────────────┐
│   Browse Funds   │
│   (Fund Catalog) │
└──────────────────┘
```

---

## 5. SSO Integration (Keycloak PKCE)

### Flow
1. User clicks "Sign in with SSO"
2. `generateCodeVerifier()` creates 64-char random string → stored in `sessionStorage`
3. `generateCodeChallenge()` creates SHA-256 base64url hash
4. Redirect to Keycloak authorization endpoint with `code_challenge` + `state`
5. User authenticates at Keycloak
6. Redirect to `/auth/callback?code=X&state=Y`
7. Frontend calls `ssoCallback(code, codeVerifier, redirectUri)` to backend
8. Backend exchanges code with Keycloak → returns JWT tokens
9. Tokens stored in `portal-auth-storage`, redirect to dashboard

### Logout
Uses `idTokenHint` for Keycloak session termination.

### Configuration (`src/config/keycloak.ts`)
```typescript
// Uses environment variables:
// VITE_KEYCLOAK_URL
// VITE_KEYCLOAK_REALM
// VITE_KEYCLOAK_CLIENT_ID
```

### PKCE Utilities (`src/utils/pkce.ts`)
- `generateCodeVerifier()` — Creates random 64-char string
- `generateCodeChallenge(verifier)` — SHA-256 → base64url

---

## 6. Trading Representative (TR) Features

### ClientGate Component
When a TR logs in, a `ClientGate` component **requires them to select a client** before accessing any features.

### TR Capabilities
- Submit risk profile requests on behalf of clients
- Initiate strategy change requests
- View client accounts and portfolios

### Implementation
- `ClientGate.tsx` (4.2KB) — gate/wrapper component
- `ClientSelector.tsx` (5.6KB) — client selection dropdown
- `useClientStore` — Zustand store for selected client
- All API requests inject `userId` parameter for the selected client

---

## 7. API Integration

### Configuration
- **Base URL**: `VITE_API_BASE_URL` (default: `http://localhost:3001`)
- **Token prefix**: `portal-` (e.g., `portal-accessToken` in localStorage)
- **Auto token refresh**: On 401 with request queuing
- **TR impersonation**: Injects `userId` parameter for selected client

### API Layer (`src/apis/`)

| File | Purpose | Tests |
|---|---|---|
| `auth/login.ts` | Traditional login | — |
| `auth/sso.ts` | Keycloak SSO | — |
| `account.ts` | Account CRUD | ✅ `account.test.ts` |
| `portfolio.ts` | Portfolio operations | ✅ `portfolio.test.ts` |
| `holdings.ts` | Holdings queries | ✅ `holdings.test.ts` |
| `riskProfile.ts` | Risk profiles | ✅ `riskProfile.test.ts` |
| `portfolioRequest.ts` | Portfolio requests | ✅ `portfolioRequest.test.ts` |
| `fundingRequest.ts` | Funding requests | ✅ `fundingRequest.test.ts` |
| `withdrawRequest.ts` | Withdrawal requests | ✅ `withdrawRequest.test.ts` |
| `tr.ts` | TR operations | — |

---

## 8. State Management

### Zustand Stores (`src/store/`)

| Store | File | Purpose | Persistence |
|---|---|---|---|
| `useAuthStore` | `useAuthStore.ts` (4.7KB) | Auth, user data, tokens | `portal-auth-storage` |
| `useClientStore` | `useClientStore.ts` (1KB) | Selected client for TR | No |
| `useSidebarStore` | `useSidebarStore.ts` (0.6KB) | Sidebar UI state | No |

### Test Coverage
| Store | Test File |
|---|---|
| `useAuthStore` | ✅ `useAuthStore.test.ts` (9.8KB) |
| `useSidebarStore` | ✅ `useSidebarStore.test.ts` (2.3KB) |

---

## 9. Types (`src/types/`)

| File | Domain |
|---|---|
| `account.ts` | Account types |
| `accountRequest.ts` | Account request types |
| `auth.ts` | Auth types |
| `fundingRequest.ts` | Funding request types |
| `holdings.ts` | Holdings types |
| `portfolioRequest.ts` | Portfolio request types |
| `riskProfile.ts` | Risk profile types |
| `withdrawRequest.ts` | Withdrawal request types |

---

## 10. Environment Variables

| Variable | Dev | UAT | Production |
|---|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3001` | `https://ms-robo-web.aws001nonprod.uobkayhian.com` | `https://ms-robo-web.aws001.uobkayhian.com` |
| `VITE_KEYCLOAK_URL` | `https://keycloak-admin-rhsso.aws001nonprod.uobkayhian.com` | same | varies |
| `VITE_KEYCLOAK_REALM` | `uobkh` | `uobkh` | varies |
| `VITE_KEYCLOAK_CLIENT_ID` | `robo-web-public` | `robo-web-public` | varies |

---

## 11. Key Scripts

```bash
bun run dev              # Dev server (port 5174)
bun run build            # Production build (tsc + vite build)
bun run test             # Vitest tests
bun run test:coverage    # Coverage report
bun run lint             # ESLint
bun run typecheck        # TypeScript type check
bun run format           # Prettier
bun run changeset        # Create changeset
bun run version:bump     # Bump version
```

---

## 12. Key Dependencies

| Package | Version | Purpose |
|---|---|---|
| `@heroui/react` | 3.0.0-beta.8 | UI component library |
| `@tanstack/react-query` | 5.90 | Server state |
| `axios` | 1.13.2 | HTTP client |
| `highcharts` | 12.4.0 | Portfolio charts |
| `react-hook-form` | 7.66 | Form management |
| `react-router` | 7.13.1 | Client-side routing |
| `zod` | 4.1.12 | Schema validation |
| `zustand` | 5.0.8 | Global state |

---

## 13. Key Differences from mfe-robo-admin

| Aspect | mfe-robo-admin | mfe-robo-web |
|---|---|---|
| Port | 5173 | 5174 |
| API Backend | ms-robo-admin (3002) | ms-robo-web (3001) |
| Token prefix | `admin-` | `portal-` |
| SSO | ❌ (username/password only) | ✅ Keycloak PKCE |
| Structure | Feature-based modules | Route-based pages |
| Charts | Highcharts + Recharts | Highcharts only |
| TR Features | Admin management | Client impersonation |
| ExcelJS | ✅ (export) | ❌ |
| Sonner | ✅ (toasts) | ❌ |
| Auth store key | `admin-auth-storage` | `portal-auth-storage` |

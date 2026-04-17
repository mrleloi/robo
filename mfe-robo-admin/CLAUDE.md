# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

React 19 + Vite 7 + TypeScript 5.9 (strict, `verbatimModuleSyntax`). State: Zustand 5 + TanStack Query 5. Routing: React Router 7. UI: HeroUI v3 beta + Tailwind 4. Forms: React Hook Form + Zod. HTTP: Axios. Tests: Vitest 4 + jsdom + Testing Library + MSW. Package manager: **Bun** (see `bun.lock`; husky runs `bun lint-staged`).

Node `>=22.16.x`. Dev port `5173`. Default API base `http://localhost:3002` (override via `VITE_API_BASE_URL`).

## Commands

```bash
bun install                        # install deps
bun run dev                        # vite dev server on :5173
bun run build                      # production build
bun run typecheck                  # tsc --noEmit
bun run lint        # / lint:fix   # eslint
bun run format      # / format:check
bun run test                       # vitest run (single pass)
bun run test:watch                 # vitest watch
bun run test:coverage              # v8 coverage, threshold 30%
bun run knip                       # find unused exports/deps
```

Run a single test: `bun run test -- path/to/file.test.ts` or by name `bun run test -- -t "expected name"`. The `vitest.config.ts` includes only `src/**/*.test.{ts,tsx}`.

## Commits & Releases

**Conventional commits are enforced by commitlint.** A custom `no-claude-footer` rule in `commitlint.config.ts` **rejects** any message containing `Generated with [Claude Code]` or `Co-Authored-By: Claude`. Do **not** add these trailers when committing in this repo — the `commit-msg` hook will block the commit.

Allowed types: `feat | fix | docs | style | refactor | perf | test | build | ci | chore | revert`. Use `bun run commit` for a commitizen-guided flow.

Versioning uses Changesets. `bun run version:bump` runs `changeset version` then `scripts/sync-version.sh`, which propagates the new version into `sonar-project.properties`, `deployment/uat.yaml`, and `deployment/prod.yaml` (image tags). Don't hand-edit versions in those files — run the script.

Pre-commit hook (`.husky/pre-commit`) runs `bun lint-staged --concurrent false`: prettier + eslint with `--max-warnings=0` on staged `.ts/.tsx/.js/.jsx`, prettier on other formats (see `.lintstagedrc.json`).

## Architecture

### Layout: `src/core` + `src/features/<domain>`

Path aliases (`tsconfig.json`): `@core/*` → `src/core`, `@features/*` → `src/features`, `@/*` → `src/`.

- `src/core/` — cross-cutting infrastructure: `api/apiManager.ts`, `auth/` (store, components, hooks, utils), shared `components/`, `layouts/`, `hooks/`, `constants/`, `utils/`.
- `src/features/<domain>/` — one folder per product area (client-management, portfolio-management, holdings, reports, user-management, etc.). **Every feature follows the same internal layout:** `apis/`, `components/`, `hooks/`, `pages/`, `types/`. Keep new code inside this shape rather than reaching across features; import shared pieces from `@core/*`.
- `src/App.tsx` — the single route table. All feature pages are `React.lazy()`-imported and wrapped in `<Suspense>`. Authenticated routes live under a `<ProtectedRoute>` shell; each feature group is further gated by `<ProtectedRoute permission="<resource>:<action>" />`. Add new routes here and update `src/constants/routes.ts` + `src/constants/menuConfig.ts`.

### API layer (`src/core/api/apiManager.ts`)

Singleton `apiManager` wrapping one Axios instance with `baseURL = ${VITE_API_BASE_URL}/api`. Key behaviors:

- **Tokens in localStorage** under `admin-accessToken` / `admin-refreshToken` (namespaced to avoid collisions with the sibling portal app).
- **Request interceptor** attaches `Authorization: Bearer <access>` and **auto-injects `companyId: 'COM-00000001'`** into the body of `POST/PUT/PATCH` requests when the caller didn't already supply one. Be aware of this when writing new mutations or tests — pass `companyId` explicitly to override.
- **Response interceptor** handles 401 by refreshing via `POST /v1/auth/refresh` (refresh token sent in the `Authorization` header, not the body), queues concurrent requests during refresh, and on refresh failure clears tokens and redirects to `/login` via `window.location.href`.
- Feature APIs import `apiManager` and expose a typed object, e.g. `usersApi = { getAll, getById, create, ... }`. Mirror this pattern rather than calling axios directly.

### Auth & permissions

`src/core/auth/store/useAuthStore.ts` — Zustand store persisted to `admin-auth-storage` in localStorage. Responsible for `login`, `logout`, `restoreSession` (called once from `App.tsx` on mount), and `fetchPermissions` (from `/v1/auth/me`).

Permission codes are `"<resource>:<action>"` strings defined in `src/core/auth/utils/permissions.ts`. `permissionSatisfies` grants access when the user has the exact code, `<resource>:manage`, `*` resource, or `*:*` (super admin). Gate UI with the `<PermissionGate>` component or `useHasPermission` hook; gate routes by passing `permission` to `<ProtectedRoute>`.

### Data fetching

TanStack Query is configured once in `App.tsx` (`staleTime: 5min`, `gcTime: 10min`, `refetchOnWindowFocus: false`, `retry: 1`). Each feature defines a hierarchical `queryKeys` object (see `features/user-management/hooks/useUsers.ts` — `userKeys.all / lists() / list(params) / detail(id)`), and mutations invalidate at the appropriate level. Side-effects surfaced via `sonner` `toast.success/error`. Follow this pattern for new features.

### Testing

MSW intercepts HTTP in tests; base handlers live in `src/test/mocks/handlers.ts` (listening on `http://localhost:3002/api`). `src/test/setup.ts` installs `jest-dom` matchers, mocks `localStorage`, `window.location`, `matchMedia`, and stubs `highcharts-react-official`. Unhandled requests fail the test (`onUnhandledRequest: 'error'`) — add a handler rather than letting it through. Tests are co-located next to source as `<Name>.test.ts(x)`. Coverage thresholds are 30% (lines/branches/functions/statements); `vitest.config.ts` excludes layouts, routes, data/, managers/, and a handful of hooks from coverage.

## Deployment

Dockerfile builds a static bundle served by nginx (`nginx.conf`). Kubernetes manifests live in `deployment/` (`base.yaml`, `uat.yaml`, `prod.yaml`). Env files `.env-uat` and `.env-prod` only hold `VITE_API_BASE_URL`.

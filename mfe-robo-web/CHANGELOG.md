# mfe-robo-web

## 1.5.2

### Patch Changes

- Update Keycloak client ID to uobkh-robo for UAT environment

## 1.5.1

### Patch Changes

- fix(quality): resolve SonarQube security hotspot, improve coverage, and remove duplicated code
  chore(env): update Keycloak client ID for UAT environment

## 1.5.0

### Minor Changes

- Add Keycloak SSO login with PKCE flow, callback route, and logout integration

## 1.4.0

### Minor Changes

- Allow bidirectional investment strategy changes (remove upward-only restriction). Show success toast after strategy update instead of navigating away. Add ToastProvider to app root. Invalidate portfolio queries after TR strategy change. Remove Primary, Status, and Current chip labels from detail page.

## 1.3.0

### Minor Changes

- feat: implement TR client impersonation feature
  feat: add TR strategy change request and pending approvals
  feat: UI improvements and dashboard data mapping
  feat: fix goals display and improve TR client selector
  feat: add bank info management, fix withdrawal flow and enum casing
  feat(portfolio): update strategy response type to reflect in-place update

## 1.2.3

### Patch Changes

- Update SonarQube coverage report

## 1.2.2

### Patch Changes

- 18b2ded: Extract shared risk constants to reduce code duplication below 3%

## 1.2.1

### Patch Changes

- Add missing tests for portfolio requests API, hooks, chart utils, and strategy hook to improve SonarQube new-code coverage

## 1.2.0

### Minor Changes

- Add client confirm/decline flow for admin portfolio requests, add portfolio request API and types for withdraw flow, rename Risk Profile to Portfolio Strategy with updated UI, align asset allocation chart with admin, and fix various request screen and funding UI issues.

## 1.1.0

### Minor Changes

- Namespace localStorage keys to prevent auth collision with admin app in the same browser. Keys renamed: `accessToken` → `portal-accessToken`, `refreshToken` → `portal-refreshToken`, `auth-storage` → `portal-auth-storage`.

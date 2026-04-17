# mfe-robo-admin

## 1.4.1

### Patch Changes

- Resolve code smells and improve test coverage for SonarQube quality gate compliance

## 1.4.0

### Minor Changes

- feat: add assign/remove managed client in user detail page
  feat: update menu config, form modal, and portfolio management components
  feat: fix approval bar button styling and UI improvements
  feat: remove search/bell and fix sidebar toggle
  fix(test): update stale test mocks for Header, UserDetailPage, and UserPortfolioListPage

## 1.3.2

### Patch Changes

- Add SonarQube coverage report

## 1.3.1

### Patch Changes

- Reduce code duplication from 9% to 2.84% and add 141 test files achieving 60% coverage

## 1.3.0

### Minor Changes

- Add funding management page for deposit approval and resolve SonarQube code quality issues
  - feat: funding management page with approve/reject workflow for deposit notifications
  - fix: resolve TypeScript errors in test files for production build
  - fix: replace logical OR with nullish coalescing operator across funding management
  - fix: add keyboard accessibility to interactive elements
  - fix: associate form labels with controls
  - fix: remove hard-coded passwords from test files
  - refactor: centralize color maps and status utilities to reduce code duplication
  - test: add unit tests for API hooks and utility functions

## 1.2.0

### Minor Changes

- Wire admin UI to real APIs replacing mock data, add CMS holdings page with real admin holdings API, add client risk profile navigation, and refactor admin portfolio request to use risk level.

## 1.1.0

### Minor Changes

- Namespace localStorage keys to prevent auth collision with portal app in the same browser. Keys renamed: `accessToken` → `admin-accessToken`, `refreshToken` → `admin-refreshToken`, `auth-storage` → `admin-auth-storage`.

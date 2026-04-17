# ms-robo-web

## 1.10.1

### Patch Changes

- fix(portfolio-request): create portfolio on first-time TR assignment confirmation
  fix: resolve build error and lint warnings
  refactor(identity): extract AuthSessionService to reduce login/SSO handler duplication

## 1.10.0

### Minor Changes

- Add Keycloak OIDC SSO integration with callback and logout handlers, controller endpoints, and environment configuration

## 1.9.0

### Minor Changes

- Allow trading representatives to login via client portal

## 1.8.0

### Minor Changes

- Sync entities from schema owner with bank info columns and TR initiator type. Replace logical OR with nullish coalescing operators. Extract shared TrRequestHelper service. Add tests for auth, withdraw-request, and TR controllers.

## 1.7.0

### Minor Changes

- feat(tr): allow any risk level direction in TR strategy change requests
  feat(portfolio): refactor strategy update to modify portfolio in-place
  feat(portfolio-request): refactor confirm handler to update portfolio in-place
  feat: add bank info to accounts, fix full redemption and auth/me response
  feat(auth): block admin roles from logging into web app
  feat: add TrCodeClient entity, fix portfolio-account linking and goals display
  feat: add TR risk profile request, strategy change request, and impersonation support
  feat: add TR accounts endpoint and allow TR role access
  refactor: extract helper methods to reduce cognitive complexity
  refactor(portfolio): remove unused RiskLevelDowngradeError and RISK_LEVEL_RANK
  refactor: replace raw SQL with TypeORM query builder via TrAccessService
  refactor: extract shared base for account request result DTOs

## 1.6.1

### Patch Changes

- Resolve SonarQube code smells and unnecessary type assertions
  - Remove unnecessary type assertions in confirm-portfolio-request handler
  - Replace TODO comments with FIXME in FNZ adapter
  - Extract sorted arrays into separate statements
  - Reduce cognitive complexity in get-funding-request and get-withdraw-request handlers

## 1.6.0

### Minor Changes

- feat(questionnaire): add optional displayValue field to AnswerOption interface
  feat(portfolio): restore upgrade-only restriction on strategy updates
  feat(ms-robo-web): add GET /accounts/:id/valuation-history endpoint
  refactor: eliminate code duplication across shared types, exceptions, and adapters
  fix(auth): default permission scope to own for least-restrictive matching
  fix(portfolio): use LEFT JOIN to include portfolios without submissions

## 1.5.1

### Patch Changes

- Refactor shared utilities, fix SonarQube issues, and remove unused storage backends
  - Extract shared utilities to eliminate code duplication
  - Resolve SonarQube maintainability and security hotspots
  - Fix all SonarQube issues and reduce code duplication
  - Remove MinIO and S3 storage backends, keep database only
  - Extract shared services and reduce handler duplication

## 1.5.0

### Minor Changes

- Complete FNZ trading integration with multi-currency and partial fills, add order execution and allocation generation, implement withdrawal balance validation and movement tracking, add funding request balance updates, add portfolio strategy update with single submission enforcement, and support client decline flow for review tasks.

## 1.4.0

### Minor Changes

- Add role field to JWT access token payload
  - Add required 'role' field (role name string) to AccessTokenPayload and JwtPayloadType
  - Update login handler to require role for authentication and include role name in token
  - Update refresh token handler to fetch role and include role + permissions in new token
  - Inject RoleRepository in refresh token handler for role lookup

## 1.3.3

### Patch Changes

- refactor(docker): replace bun with node runtime and update uat config

## 1.3.2

### Patch Changes

- Fix route path syntax for path-to-regexp v8 compatibility

  Update wildcard parameter from `:key(*)` to `*key` in files controller to fix TypeError caused by path-to-regexp v8 breaking change in NestJS 11.

## 1.3.1

### Patch Changes

- Add unit tests for storage configuration, S3 config, files controller, and file attachment repository

## 1.3.0

### Minor Changes

- ## Multi-backend file storage support
  - feat: add multi-backend file storage support (S3, Database, MinIO)
  - chore: change default storage backend to database
  - refactor: use nullish coalescing operator instead of logical OR

  ### Storage backends now supported:
  - **Database** (default): Store files in PostgreSQL using `file_attachments` table
  - **MinIO**: Object storage compatible with S3 API
  - **S3**: AWS S3 cloud storage

  Configure via `STORAGE_BACKEND` environment variable: `database`, `minio`, or `s3`

## 1.2.7

### Patch Changes

- Refactor query handlers to eliminate code duplication
  - Add `formatPersonName` utility function for consistent name formatting
  - Add `WithdrawRequestMapper` with `toListItem()` and `toDetailedListItem()` methods
  - Add `FundingRequestMapper` with `toListItem()` method
  - Refactor 4 query handlers to use centralized mappers instead of inline mapping logic

## 1.2.6

### Patch Changes

- Replace `||` with `??` for nullish coalescing across funding-request, withdraw-request, trading, and domain services. Remove hardcoded IP fallbacks from e2e tests to rely on `.env.test` environment variables instead.

## 1.2.5

### Patch Changes

- Replace `||` with `??` for nullish coalescing and fix test IP constants
  - Use nullish coalescing operator (`??`) instead of logical OR (`||`) for default values to properly handle falsy values
  - Fix circular reference in TEST_IP constants in e2e test helpers
  - Make test IP addresses configurable via environment variables

## 1.2.4

### Patch Changes

- Replace DATABASE_URL with individual database config parameters
  - Remove `DATABASE_URL` environment variable
  - Add separate `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, and `DATABASE_NAME` parameters
  - Update database configuration validation to use individual parameters
  - Update `.env.example` and `.env.test` with new configuration format

## 1.2.3

### Patch Changes

- Extract shared DTOs, validation services, and e2e test helpers
  - Add shared pagination DTOs (PaginationQueryDto, DateRangeQueryDto, PaginatedDateRangeQueryDto)
  - Create reusable RequestStatusChangeResult for funding/withdraw request handlers
  - Extract common RequestValidationService for cross-domain validation logic
  - Refactor e2e tests with TestAppFactory, TestSeeding, and TestUsers helpers
  - Improve coverage reporting for SonarQube accuracy

## 1.2.2

### Patch Changes

- refactor testing

## 1.2.1

### Patch Changes

- ### Test Infrastructure
  - Add `TestBuilder` utility for creating test entities with fluent API
  - Add `RepositoryMockFactory` for consistent repository mocking
  - Add `IntegrationTestHelper` for database setup in integration tests

  ### Test Coverage
  - Add comprehensive unit tests for handlers, services, and infrastructure
  - Add E2E integration tests for authorization and trading flows
  - Add unit tests for questionnaire and withdraw-request domains

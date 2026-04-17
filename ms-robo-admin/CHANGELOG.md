# ms-robo-admin

## 1.10.0

### Minor Changes

- Overhaul SUS8 user sync flow: insert DB before calling Onboarding API with rollback on failure, identify existing users by username or email, hard delete on rollback, normalize emails to lowercase, use accountNo as fallback mobile number, and fix missing email/referenceId in user creation.

## 1.9.0

### Minor Changes

- feat(env): update keycloak environment configuration
  fix(persistence): add missing findByEmail to UserRepositoryAdapter
  fix(sonar): exclude migrations and seeds from duplication detection

## 1.8.0

### Minor Changes

- Switch UserSyncService to Onboarding API for user provisioning, add Keycloak and Onboarding API configurations, and reduce cognitive complexity in handleUserSync

## 1.7.1

### Patch Changes

- Disable init-migration container in UAT deployment

## 1.7.0

### Minor Changes

- Add bank info columns to account entity and TR initiator type to portfolio assignment details. Improve test coverage for identity, config, and user-sync modules. Fix SonarQube code smells and reduce test duplication.

## 1.6.0

### Minor Changes

- feat(questionnaire): allow any risk level direction in client risk profile update
  feat(portfolio): allow any risk level direction in admin portfolio requests
  feat(auth): block client role from logging into admin app
  feat: add TrCodeClient entity for direct TR-client assignment
  feat: add CLI sync command, default role/company lookup, and mock SUS8 adapter
  feat: replace SUS8 REST API with Redshift datalake integration
  feat: add keycloakSubjectId column to user entity
  fix: show all withdrawal requests instead of only admin-created ones
  fix: remove invalid edFlag filter and update Keycloak client config
  refactor(identity): extract helpers from assignManagedClient to reduce cognitive complexity
  refactor(portfolio): remove unused RiskLevelDowngradeError and RISK_LEVEL_RANK
  refactor: replace raw SQL with TypeORM query builder in TR management

## 1.5.1

### Patch Changes

- Resolve all SonarQube code smells and reduce cognitive complexity
  - Reduce cognitive complexity to ≤15 in 12 handler/service files
  - Replace TODO comments with logger.warn placeholders in email adapters
  - Separate chained .sort() operations into standalone statements
  - Extract nested ternary operations into readable variables
  - Group createOrderForLine params into interface

## 1.5.0

### Minor Changes

- feat(client,portfolio): add admin listing endpoints and unit tests
  feat(ms-robo-admin): include role permissions in auth/me response
  refactor: eliminate code duplication across shared types, exceptions, and DTOs
  fix(auth): update permission seed data and guard scope defaults
  fix(identity): filter undefined values in PATCH update to preserve existing fields

## 1.4.1

### Patch Changes

- fix(funding): allow admin to view all funding requests without user filter
  refactor(storage): remove MinIO and S3 storage backends, keep database only
  refactor(admin-api): reduce code duplication and resolve SonarQube issues
  refactor(test): migrate test files to use centralized mock helpers and eliminate duplicated mock code
  fix(test): replace hard-coded passwords with shared test fixtures

## 1.4.0

### Minor Changes

- Add FNZ/Tapico trading integration, admin holdings endpoints, month-end valuation snapshots, public holidays management, review tasks implementation, portfolio strategy risk level downgrade prevention, and admin-initiated portfolio request with suggested risk level support.

## 1.3.2

### Patch Changes

- fix(auth): include role name in JWT token for AdminOnlyGuard

## 1.3.1

### Patch Changes

- release new

## 1.3.0

### Minor Changes

- feat(auth): load user role in JWT validation for role-based access
  perf(test): switch from ts-jest to @swc/jest for faster test transforms

## 1.2.11

### Patch Changes

- Fix indentation issue in uat deployment config

## 1.2.10

### Patch Changes

- chore(docker): migrate from npm to bun and update uat config

## 1.2.9

### Patch Changes

- fix(files): update wildcard route syntax for path-to-regexp v8 compatibility
  - Changed `@Get(':key(*)')` to `@Get('*key')` in FilesController to fix Swagger/path-to-regexp parsing error
  - Updated default port to 3002 in .env.example

## 1.2.8

### Patch Changes

- Clear lcov.info and improve test utility defaults

## 1.2.7

### Patch Changes

- d1d96cc: refactor: replace logical OR with nullish coalescing operator

  Use `??` instead of `||` for safer default value assignments across 14 files. The nullish coalescing operator only falls back when the value is `null` or `undefined`, preserving valid falsy values like `0` or empty strings where appropriate.

## 1.2.6

### Patch Changes

- Change default storage backend from minio to database
  - Update default `STORAGE_BACKEND` to 'database' across all configs (.env.example, .env.test, storage.config.ts, storage.module.ts)
  - Comment out MinIO services in e2e docker-compose (not needed for database backend)
  - Replace manual migration with TypeORM-generated migration for file_attachments table
  - Add storage configuration documentation in deployment files (uat.yaml, prod.yaml)

## 1.2.4

### Patch Changes

- ### Refactoring
  - Enhance test coverage and structure for notification and repository adapters
  - Remove deprecated LegacyUser and LegacySession type annotations

## 1.2.3

### Patch Changes

- Extract FundingRequestMapper and add comprehensive unit tests
  - Add FundingRequestMapper class to centralize response mapping logic for funding request queries
  - Add extensive unit test coverage for domain errors, value objects, services, and infrastructure adapters
  - Improve overall test coverage: Statement 96.37%, Branch 78.34%, Function 91.12%, Line 96.49%
  - Add 225 new unit tests across 13 new test suites

## 1.2.2

### Patch Changes

- - refactor: reorganize test structure and consolidate configuration
  - chore: track coverage/lcov.info

## 1.2.1

### Patch Changes

- - fix: replace Math.random with crypto.randomBytes for secure transaction ref codes
  - refactor: externalize user seed data to JSON configuration file
  - test: add comprehensive unit tests for CQRS handlers and controllers

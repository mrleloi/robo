/**
 * Test Helpers Index
 * Re-exports all test helper utilities for convenient importing.
 *
 * @example
 * ```typescript
 * import {
 *   setupControllerTest,
 *   createMockExecutionContext,
 *   createMockUserRepository,
 * } from '@test/helpers';
 * ```
 */

// Controller test utilities
export {
  setupControllerTest,
  createMockCommandBus,
  createMockQueryBus,
  createCleanupHook,
  createMockUser,
  createMockUserWithRelations,
  createMockResponse,
  createMockRequest,
  type ControllerTestSetup,
  type ControllerTestOptions,
  type MockCommandBus,
  type MockQueryBus,
  type MockUserOptions,
  type MockAgentInfo,
  type MockClientInfo,
  type MockAccountInfo,
} from './controller-test-utils';

// Guard test utilities
export {
  createMockExecutionContext,
  createMockReflector,
  setupGuardTest,
  createMockGuardUser,
  expectMetadataCheck,
  type MockContextOptions,
  type GuardTestSetup,
  type MockGuardUser,
} from './guard-test-utils';

// Repository mocks (domain-specific)
export {
  createMockUserRepository,
  createMockSessionRepository,
  createMockTokenService,
  createMockPasswordHasher,
  createMockRoleRepository,
  createMockIdGeneratorPort,
  createIdentityMocks,
  createAuthorizationMocks,
  createMockPortfolioRequestRepository,
  createMockPortfolioRepository,
  createMockSubmissionRepository,
  createMockFundingRequestRepository,
  createMockPortfolioRequestNotificationPort,
  createMockFundingNotificationPort,
  createMockAccountRepository,
  createMockAccountGroupRepository,
  createMockClientRepository,
  createMockInstrumentRepository,
  createMockAccountMovementRepository,
  createMockAccountHoldingRepository,
  createMockAccountBalanceRepository,
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
  createMockQuestionRepository,
  createMockPortfolioTemplateRepository,
  createMockFnzOrderPort,
  createMockFileStoragePort,
  createMockGoalRepository,
  createMockPortfolioDetailRepository,
  createMockLogger,
  createMockQueryRunner,
  createMockDataSource,
  type IdentityMocks,
  type AuthorizationMocks,
} from './repository-mocks';

// TypeORM repository utilities
export {
  createMockQueryBuilder,
  createMockRepository,
  createMockIdGenerator,
  createRepositoryAdapterTestSetup,
  type RepositoryAdapterTestSetup,
} from './repository-test-utils';

// Notification adapter utilities
export {
  setupLoggerSpy,
  createMockAccountRequest,
  createMockFundingRequest,
  createMockWithdrawalRequest,
  type LoggerSpySetup,
  type MockAccountRequestOptions,
} from './notification-adapter-test-utils';

// Config test utilities
export { createConfigTestSetup } from './config-test-utils';

// Identity test fixtures
export {
  createMockUserFixture,
  createMockSessionFixture,
  createMockUserWithRelationsFixture,
  mockRoleWithPermissions,
  mockAccessTokenResult,
  mockRefreshTokenResult,
  mockUserWithAgentRelations,
} from './identity-test-fixtures';

// E2E test harness
export {
  setupE2ETest,
  teardownE2ETest,
  createUserManager,
  createAuthRequest,
  loginAndGetToken,
  createTestUser,
  createTestUsers,
  createTestCompany,
  syncProfileNumbers,
  generateTestId,
  EntityTypes,
  TestUserManager,
  type E2ETestContext,
  type E2ETestContextWithCompany,
  type E2ESetupOptions,
  type TokenCache,
  type TestUserData,
} from './e2e-test-harness';

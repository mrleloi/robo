/**
 * Repository Mock Utilities
 * Provides pre-configured mock factories for domain-specific repositories and ports.
 */

import type { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import type { SessionRepositoryPort } from '@core/application/identity/ports/session-repository.port';
import type { TokenServicePort } from '@core/application/identity/ports/token-service.port';
import type { PasswordHasherPort } from '@core/application/identity/ports/password-hasher.port';
import type { RoleRepositoryPort } from '@core/application/authorization/ports/role-repository.port';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import type { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports/portfolio-request-repository.port';
import type { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import type { PortfolioRequestNotificationPort } from '@core/application/portfolio-request/ports/notification.port';
import type { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import type { FundingRequestRepositoryPort } from '@core/application/funding-request/ports/funding-request-repository.port';
import type { FundingNotificationPort } from '@core/application/funding-request/ports/notification.port';
import type { WithdrawRequestRepositoryPort } from '@core/application/withdraw-request/ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '@core/application/withdraw-request/ports/notification.port';
import type { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import type { PortfolioTemplatePort } from '@core/application/portfolio-template/ports/portfolio-template.port';
import type { FnzOrderPort } from '@core/application/trading/ports/fnz-order.port';
import type { FileStoragePort } from '@core/application/shared/ports/file-storage.port';
import type { GoalPort } from '@core/application/portfolio-request/ports/goal.port';
import type { PortfolioDetailPort } from '@core/application/portfolio-request/ports/portfolio-detail.port';
import type {
  AccountRepository,
  AccountGroupRepository,
  ClientRepository,
} from '@persistence/repositories/abstracts/account.repository';
import type { InstrumentRepository } from '@persistence/repositories/abstracts/instrument.repository';
import type { AccountMovementRepository } from '@persistence/repositories/abstracts/account-movement.repository';
import type { AccountHoldingRepository } from '@persistence/repositories/abstracts/account-holding.repository';
import type { AccountBalanceRepository } from '@persistence/repositories/abstracts/account-balance.repository';
import type { DataSource, QueryRunner } from 'typeorm';

/**
 * Creates a mock UserRepositoryPort with all methods as jest mocks.
 */
export function createMockUserRepository(): jest.Mocked<UserRepositoryPort> {
  return {
    findById: jest.fn(),
    findByIds: jest.fn(),
    findByUsername: jest.fn(),
    findManyWithPagination: jest.fn(),
    findManyWithPaginationAndRelations: jest.fn(),
    findByIdWithRelations: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
}

/**
 * Creates a mock SessionRepositoryPort with all methods as jest mocks.
 */
export function createMockSessionRepository(): jest.Mocked<SessionRepositoryPort> {
  return {
    findById: jest.fn(),
    findByHash: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    deleteById: jest.fn(),
    deleteByUserId: jest.fn(),
    deleteByUserIdWithExclude: jest.fn(),
  };
}

/**
 * Creates a mock TokenServicePort with all methods as jest mocks.
 */
export function createMockTokenService(): jest.Mocked<TokenServicePort> {
  return {
    signAccessToken: jest.fn(),
    signRefreshToken: jest.fn(),
  };
}

/**
 * Creates a mock PasswordHasherPort with all methods as jest mocks.
 */
export function createMockPasswordHasher(): jest.Mocked<PasswordHasherPort> {
  return {
    hash: jest.fn(),
    compare: jest.fn(),
  };
}

/**
 * Creates a mock RoleRepositoryPort with all methods as jest mocks.
 */
export function createMockRoleRepository(): jest.Mocked<RoleRepositoryPort> {
  return {
    findById: jest.fn(),
    findByIdWithPermissions: jest.fn(),
    findByName: jest.fn(),
    findAll: jest.fn(),
    findAllWithPermissions: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    getPermissionsForRole: jest.fn(),
    addPermissionToRole: jest.fn(),
    removePermissionFromRole: jest.fn(),
    countUsersWithRole: jest.fn(),
  };
}

/**
 * Creates a mock IdGeneratorPort with all methods as jest mocks.
 * Note: This is also available in repository-test-utils.ts as createMockIdGenerator.
 */
export function createMockIdGeneratorPort(): jest.Mocked<IdGeneratorPort> {
  return {
    generate: jest.fn(),
    generateBatch: jest.fn(),
  };
}

/**
 * Common Identity handler dependencies bundle.
 */
export interface IdentityMocks {
  userRepository: jest.Mocked<UserRepositoryPort>;
  sessionRepository: jest.Mocked<SessionRepositoryPort>;
  tokenService: jest.Mocked<TokenServicePort>;
  passwordHasher: jest.Mocked<PasswordHasherPort>;
}

/**
 * Creates a bundle of all common identity-related mocks.
 * Useful for login, register, refresh token handlers, etc.
 */
export function createIdentityMocks(): IdentityMocks {
  return {
    userRepository: createMockUserRepository(),
    sessionRepository: createMockSessionRepository(),
    tokenService: createMockTokenService(),
    passwordHasher: createMockPasswordHasher(),
  };
}

/**
 * Authorization handler dependencies bundle.
 */
export interface AuthorizationMocks {
  roleRepository: jest.Mocked<RoleRepositoryPort>;
  idGenerator: jest.Mocked<IdGeneratorPort>;
}

/**
 * Creates a bundle of authorization-related mocks.
 */
export function createAuthorizationMocks(): AuthorizationMocks {
  return {
    roleRepository: createMockRoleRepository(),
    idGenerator: createMockIdGeneratorPort(),
  };
}

/**
 * Creates a mock PortfolioRequestRepositoryPort with all methods as jest mocks.
 */
export function createMockPortfolioRequestRepository(): jest.Mocked<PortfolioRequestRepositoryPort> {
  return {
    findById: jest.fn(),
    findByAccount: jest.fn(),
    findByRequester: jest.fn(),
    findWithFilters: jest.fn(),
    findPendingApprovals: jest.fn(),
    findPendingUserConfirmations: jest.fn(),
    hasPendingRequest: jest.fn(),
    countCompletedByAccount: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
}

/**
 * Creates a mock PortfolioPort with all methods as jest mocks.
 */
export function createMockPortfolioRepository(): jest.Mocked<PortfolioPort> {
  return {
    findById: jest.fn(),
    findByIdWithSubmission: jest.fn(),
    findByRiskLevel: jest.fn(),
    findByCompany: jest.fn(),
    findByCompanyAndRiskLevel: jest.fn(),
    findModelPortfolioByCompanyAndRiskLevel: jest.fn(),
    create: jest.fn(),
    findByUserId: jest.fn(),
    findByIdWithRequestStatus: jest.fn(),
    isOwner: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    countByUserId: jest.fn(),
    findAllPaginated: jest.fn(),
    findAllForExport: jest.fn(),
    findAllForAllocationExport: jest.fn(),
  };
}

/**
 * Creates a mock SubmissionRepositoryPort with all methods as jest mocks.
 */
export function createMockSubmissionRepository(): jest.Mocked<SubmissionRepositoryPort> {
  return {
    findById: jest.fn(),
    findByIdWithAnswers: jest.fn(),
    findByAccountId: jest.fn(),
    findByUserAndGoal: jest.fn(),
    findByUser: jest.fn(),
    findAll: jest.fn(),
    countByUserAndGoal: jest.fn(),
    create: jest.fn(),
    createAnswer: jest.fn(),
    createAnswers: jest.fn(),
    update: jest.fn(),
    updateAnswers: jest.fn(),
    remove: jest.fn(),
  };
}

/**
 * Creates a mock object with common request repository methods (shared by funding/withdraw).
 */
function createMockRequestRepository() {
  return {
    findById: jest.fn(),
    findByAccount: jest.fn(),
    findByRequester: jest.fn(),
    findWithFilters: jest.fn(),
    findPendingApprovals: jest.fn(),
    hasPendingRequest: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
}

/**
 * Creates a mock FundingRequestRepositoryPort with all methods as jest mocks.
 */
export function createMockFundingRequestRepository(): jest.Mocked<FundingRequestRepositoryPort> {
  return createMockRequestRepository() as jest.Mocked<FundingRequestRepositoryPort>;
}

/**
 * Creates a mock PortfolioRequestNotificationPort with all methods as jest mocks.
 */
export function createMockPortfolioRequestNotificationPort(): jest.Mocked<PortfolioRequestNotificationPort> {
  return {
    notifyRequestCreated: jest.fn(),
    notifyRequestSubmitted: jest.fn(),
    notifyAdminRequestCreated: jest.fn(),
    notifyUserConfirmed: jest.fn(),
    notifyRequestApproved: jest.fn(),
    notifyRequestRejected: jest.fn(),
    notifyRequestCompleted: jest.fn(),
    notifyRequestCancelled: jest.fn(),
    notifyPendingApproval: jest.fn(),
    notifyPendingUserConfirmation: jest.fn(),
  };
}

/**
 * Creates a mock FundingNotificationPort with all methods as jest mocks.
 */
export function createMockFundingNotificationPort(): jest.Mocked<FundingNotificationPort> {
  return {
    notifyRequestCreated: jest.fn(),
    notifyRequestApproved: jest.fn(),
    notifyRequestRejected: jest.fn(),
    notifyRequestCompleted: jest.fn(),
  };
}

/**
 * Creates a mock AccountRepository with all methods as jest mocks.
 */
export function createMockAccountRepository(): jest.Mocked<AccountRepository> {
  return {
    findById: jest.fn(),
    findByName: jest.fn(),
    findByAgent: jest.fn(),
    findByStatus: jest.fn(),
    findDefaultByUserId: jest.fn(),
    isOwnedByUser: jest.fn(),
    findByUserIdWithPortfolios: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  } as jest.Mocked<AccountRepository>;
}

/**
 * Creates a mock AccountGroupRepository with all methods as jest mocks.
 */
export function createMockAccountGroupRepository(): jest.Mocked<AccountGroupRepository> {
  return {
    findById: jest.fn(),
    findByName: jest.fn(),
    findDefault: jest.fn(),
    findAll: jest.fn(),
    findAllWithPagination: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  } as jest.Mocked<AccountGroupRepository>;
}

/**
 * Creates a mock ClientRepository with all methods as jest mocks.
 */
export function createMockClientRepository(): jest.Mocked<ClientRepository> {
  return {
    findById: jest.fn(),
    findByName: jest.fn(),
    findByNric: jest.fn(),
    findByUser: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    findWithFilters: jest.fn(),
  } as jest.Mocked<ClientRepository>;
}

/**
 * Creates a mock InstrumentRepository with all methods as jest mocks.
 */
export function createMockInstrumentRepository(): jest.Mocked<InstrumentRepository> {
  return {
    findById: jest.fn(),
    findByTicker: jest.fn(),
    findByIsin: jest.fn(),
    findByAssetClass: jest.fn(),
    findByMarket: jest.fn(),
    search: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    count: jest.fn(),
    createMany: jest.fn(),
    findByTickerOrIsin: jest.fn(),
    hasRelatedRecords: jest.fn(),
  } as jest.Mocked<InstrumentRepository>;
}

/**
 * Creates a mock AccountMovementRepository with all methods as jest mocks.
 */
export function createMockAccountMovementRepository(): jest.Mocked<AccountMovementRepository> {
  return {
    findById: jest.fn(),
    findByTransRefCode: jest.fn(),
    findByAccount: jest.fn(),
    findByAccountWithFilters: jest.fn(),
    findOpenOrders: jest.fn(),
    findByAccountAndInstrument: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateStatus: jest.fn(),
  } as jest.Mocked<AccountMovementRepository>;
}

/**
 * Creates a mock AccountHoldingRepository with all methods as jest mocks.
 */
export function createMockAccountHoldingRepository(): jest.Mocked<AccountHoldingRepository> {
  return {
    findById: jest.fn(),
    findByAccount: jest.fn(),
    findByAccountAndInstrument: jest.fn(),
    findByInstrument: jest.fn(),
    findAll: jest.fn(),
    findAllPaginated: jest.fn(),
    findByAccountWithValuation: jest.fn(),
    getTotalHoldingsValue: jest.fn(),
    create: jest.fn(),
    createMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    upsertSnapshot: jest.fn(),
  } as jest.Mocked<AccountHoldingRepository>;
}

/**
 * Creates a mock AccountBalanceRepository with all methods as jest mocks.
 */
export function createMockAccountBalanceRepository(): jest.Mocked<AccountBalanceRepository> {
  return {
    findById: jest.fn(),
    findByAccount: jest.fn(),
    findByAccountAndCurrency: jest.fn(),
    findLatestByAccount: jest.fn(),
    getTotalBalanceInBaseCurrency: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    upsertSnapshot: jest.fn(),
  } as jest.Mocked<AccountBalanceRepository>;
}

/**
 * Creates a mock WithdrawRequestRepositoryPort with all methods as jest mocks.
 */
export function createMockWithdrawRequestRepository(): jest.Mocked<WithdrawRequestRepositoryPort> {
  return createMockRequestRepository() as jest.Mocked<WithdrawRequestRepositoryPort>;
}

/**
 * Creates a mock WithdrawNotificationPort with all methods as jest mocks.
 */
export function createMockWithdrawNotificationPort(): jest.Mocked<WithdrawNotificationPort> {
  return {
    notifyRequestCreated: jest.fn(),
    notifyRequestSubmitted: jest.fn(),
    notifyRequestApproved: jest.fn(),
    notifyRequestRejected: jest.fn(),
    notifyRequestCompleted: jest.fn(),
    notifyRequestCancelled: jest.fn(),
    notifyPendingApproval: jest.fn(),
  };
}

/**
 * Creates a mock QuestionRepositoryPort with all methods as jest mocks.
 */
export function createMockQuestionRepository(): jest.Mocked<QuestionRepositoryPort> {
  return {
    findById: jest.fn(),
    findByName: jest.fn(),
    findByCompanyAndPage: jest.fn(),
    findByPage: jest.fn(),
    findMainQuestions: jest.fn(),
    findWithChildren: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    countByName: jest.fn(),
  };
}

/**
 * Creates a mock PortfolioTemplatePort with all methods as jest mocks.
 */
export function createMockPortfolioTemplateRepository(): jest.Mocked<PortfolioTemplatePort> {
  return {
    findTemplates: jest.fn(),
    findTemplateById: jest.fn(),
    createTemplate: jest.fn(),
    updateTemplate: jest.fn(),
    softDeleteTemplate: jest.fn(),
    templateExists: jest.fn(),
    copyTemplate: jest.fn(),
  };
}

/**
 * Creates a mock FnzOrderPort with all methods as jest mocks.
 */
export function createMockFnzOrderPort(): jest.Mocked<FnzOrderPort> {
  return {
    submitOrders: jest.fn(),
    getOrderStatuses: jest.fn(),
    getHoldings: jest.fn(),
    getCashBalances: jest.fn(),
  };
}

/**
 * Creates a mock FileStoragePort with all methods as jest mocks.
 */
export function createMockFileStoragePort(): jest.Mocked<FileStoragePort> {
  return {
    upload: jest.fn(),
    getPresignedUrl: jest.fn(),
    delete: jest.fn(),
  };
}

/**
 * Creates a mock GoalPort with all methods as jest mocks.
 */
export function createMockGoalRepository(): jest.Mocked<GoalPort> {
  return {
    findById: jest.fn(),
    findByPortfolioId: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };
}

/**
 * Creates a mock PortfolioDetailPort with all methods as jest mocks.
 */
export function createMockPortfolioDetailRepository(): jest.Mocked<PortfolioDetailPort> {
  return {
    findByPortfolioId: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
    deleteByPortfolioId: jest.fn(),
  };
}

/**
 * Creates a mock logger with common logging methods.
 */
export function createMockLogger(): jest.Mocked<{
  setContext: jest.Mock;
  log: jest.Mock;
  info: jest.Mock;
  error: jest.Mock;
  warn: jest.Mock;
  debug: jest.Mock;
  verbose: jest.Mock;
}> {
  return {
    setContext: jest.fn(),
    log: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    verbose: jest.fn(),
  };
}

/**
 * Creates a mock QueryRunner for transaction testing.
 */
export function createMockQueryRunner(): jest.Mocked<
  Pick<
    QueryRunner,
    | 'connect'
    | 'startTransaction'
    | 'commitTransaction'
    | 'rollbackTransaction'
    | 'release'
  >
> & { manager: Record<string, jest.Mock> } {
  return {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {},
  } as any;
}

/**
 * Creates a mock DataSource with createQueryRunner method.
 */
export function createMockDataSource(
  queryRunner?: ReturnType<typeof createMockQueryRunner>,
): jest.Mocked<Pick<DataSource, 'createQueryRunner'>> {
  const qr = queryRunner ?? createMockQueryRunner();
  return {
    createQueryRunner: jest.fn().mockReturnValue(qr),
  } as any;
}

// Re-export the TypeORM mock utilities
export {
  createMockQueryBuilder,
  createMockRepository,
  createMockIdGenerator,
  createRepositoryAdapterTestSetup,
  type RepositoryAdapterTestSetup,
} from './repository-test-utils';

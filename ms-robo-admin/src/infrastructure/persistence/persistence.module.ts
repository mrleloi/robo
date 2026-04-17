import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// ============================================================================
// ENTITIES - Centralized entity imports from persistence/entities
// ============================================================================

// Identity Entities (renamed from core)
import { UserEntity } from './entities/identity/user.entity';
import { SessionEntity } from './entities/identity/session.entity';

// System Entities
import { FieldPropertyEntity } from './entities/system/field-property.entity';
import { SystemParameterEntity } from './entities/system/parameter.entity';
import { ProfileNumberEntity } from './entities/system/profile-number.entity';
import { AuditLogEntity } from './entities/system/audit-log.entity';

// Reference Data Entities
import { CountryEntity } from './entities/reference/country.entity';
import { PublicHolidayEntity } from './entities/reference/public-holiday.entity';

// Organization Entities
import { CompanyEntity } from './entities/organization/company.entity';
import { BranchEntity } from './entities/organization/branch.entity';
import { AgentEntity } from './entities/organization/agent.entity';
import { ContactEntity } from './entities/organization/contact.entity';
import { TrCodeEntity } from './entities/organization/tr-code.entity';
import { TrCodeAccountEntity } from './entities/organization/tr-code-account.entity';
import { TrCodeClientEntity } from './entities/organization/tr-code-client.entity';

// Account Entities
import { AccountGroupEntity } from './entities/account/account-group.entity';
import { AccountEntity } from './entities/account/account.entity';
import { ClientEntity } from './entities/account/client.entity';
import { ClientAccountEntity } from './entities/account/client-account.entity';
import { AccountRequestEntity } from './entities/account/account-request.entity';

// Instrument Entities
import { InstrumentEntity } from './entities/instrument/instrument.entity';
import { PriceEntity } from './entities/instrument/price.entity';
import { CurrencyEntity } from './entities/instrument/currency.entity';

// Holdings Entities
import { AccountHoldingEntity } from './entities/holdings/account-holding.entity';
import { AccountBalanceEntity } from './entities/holdings/account-balance.entity';
import { AccountMovementEntity } from './entities/holdings/account-movement.entity';
import { CurrencyRateEntity } from './entities/holdings/currency-rate.entity';
import { CorporateActionEntity } from './entities/holdings/corporate-action.entity';

// Portfolio Entities
import { PortfolioEntity } from './entities/portfolio/portfolio.entity';
import { PortfolioDetailEntity } from './entities/portfolio/portfolio-detail.entity';
import { GoalEntity } from './entities/portfolio/goal.entity';

// Questionnaire Entities
import { QuestionEntity } from './entities/questionnaire/question.entity';
import { QuestionConditionEntity } from './entities/questionnaire/question-condition.entity';
import { QuestionSubmissionEntity } from './entities/questionnaire/question-submission.entity';
import { QuestionAnswerEntity } from './entities/questionnaire/question-answer.entity';

// Import Entities (Staging Tables)
import { ImportBatchEntity } from './entities/import/import-batch.entity';
import { ImportBatchDetailEntity } from './entities/import/import-batch-detail.entity';
import { ImpAccBalanceEntity } from './entities/import/imp-acc-balance.entity';
import { ImpAccHoldingEntity } from './entities/import/imp-acc-holding.entity';
import { ImpAccMovementEntity } from './entities/import/imp-acc-movement.entity';
import { ImpAccountEntity } from './entities/import/imp-account.entity';
import { ImpAccSettlementEntity } from './entities/import/imp-acc-settlement.entity';
import { ImpAgentEntity } from './entities/import/imp-agent.entity';
import { ImpClientEntity } from './entities/import/imp-client.entity';
import { ImpExchRateEntity } from './entities/import/imp-exch-rate.entity';
import { ImpInstrumentEntity } from './entities/import/imp-instrument.entity';

// Authorization Entities (RBAC)
import { RoleEntity } from './entities/authorization/role.entity';
import { RolePermissionEntity } from './entities/authorization/role-permission.entity';

// Files Entities
import { FileAttachmentEntity } from './entities/files/file-attachment.entity';

// ============================================================================
// REPOSITORY ABSTRACTS
// ============================================================================

import {
  UserRepository,
  SessionRepository,
  FieldPropertyRepository,
  SystemParameterRepository,
  CompanyRepository,
  BranchRepository,
  AgentRepository,
  TrCodeRepository,
  TrCodeAccountRepository,
  AccountRepository,
  AccountGroupRepository,
  ClientRepository,
  ClientAccountRepository,
  InstrumentRepository,
  PriceRepository,
  CurrencyRateRepository,
  AccountHoldingRepository,
  AccountMovementRepository,
  AccountBalanceRepository,
  RoleRepository,
  FileAttachmentRepository,
  PublicHolidayRepository,
} from './repositories/abstracts';

// ============================================================================
// REPOSITORY IMPLEMENTATIONS
// ============================================================================

import {
  UsersRelationalRepository,
  SessionRepositoryImpl,
} from './repositories/identity';

import {
  AccountRelationalRepository,
  AccountGroupRelationalRepository,
  ClientRelationalRepository,
  ClientAccountRelationalRepository,
} from './repositories/account';

import {
  InstrumentRelationalRepository,
  PriceRelationalRepository,
  CurrencyRateRelationalRepository,
} from './repositories/instrument';

import {
  CompanyRelationalRepository,
  BranchRelationalRepository,
  AgentRelationalRepository,
  TrCodeRelationalRepository,
  TrCodeAccountRelationalRepository,
} from './repositories/organization';

import {
  FieldPropertyRelationalRepository,
  SystemParameterRelationalRepository,
} from './repositories/system';

import {
  QuestionRelationalRepository,
  SubmissionRelationalRepository,
} from './repositories/questionnaire';

import {
  AccountHoldingRelationalRepository,
  AccountMovementRelationalRepository,
  AccountBalanceRelationalRepository,
} from './repositories/holdings';

import {
  PortfolioRequestRelationalRepository,
  PortfolioRelationalRepository,
  GoalRelationalRepository,
  PortfolioDetailRelationalRepository,
} from './repositories/portfolio-request';

import { PortfolioTemplateRelationalRepository } from './repositories/portfolio-template';

import { RoleRelationalRepository } from './repositories/authorization';

import { FileAttachmentRelationalRepository } from './repositories/files';

import { PublicHolidayRelationalRepository } from './repositories/reference';

// Adapters
import { UserRepositoryAdapter } from './adapters/user-repository.adapter';

// Injection tokens for questionnaire and shared infrastructure
import {
  QUESTION_REPOSITORY,
  SUBMISSION_REPOSITORY,
  ID_GENERATOR,
  ACCOUNT_REPOSITORY,
  AGENT_REPOSITORY,
  BRANCH_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_REPOSITORY,
  GOAL_REPOSITORY,
  PORTFOLIO_DETAIL_REPOSITORY,
  ROLE_REPOSITORY,
  USER_REPOSITORY,
  CLIENT_REPOSITORY,
  ACCOUNT_HOLDING_REPOSITORY,
  ACCOUNT_MOVEMENT_REPOSITORY,
  ACCOUNT_BALANCE_REPOSITORY,
  PORTFOLIO_TEMPLATE_REPOSITORY,
  FILE_ATTACHMENT_REPOSITORY,
  PUBLIC_HOLIDAY_REPOSITORY,
  TR_CODE_REPOSITORY,
  TR_CODE_ACCOUNT_REPOSITORY,
} from '@shared/constants/injection-tokens';

// ID Generator Adapter
import { SequentialIdGeneratorAdapter } from '@infrastructure/external/id-generator';

/**
 * Global Persistence Module
 *
 * This module centralizes all entity registrations and repository providers.
 * It is marked as @Global(), making all repositories available throughout the application
 * without needing to import TypeOrmModule.forFeature([...]) in individual feature modules.
 *
 * Benefits:
 * - Single source of truth for all database entities
 * - Simplified feature module configuration
 * - Consistent repository injection pattern
 * - Easier maintenance and testing
 *
 * Usage in Feature Modules:
 * Simply inject the repository abstract class in your services/use cases:
 *
 * @example
 * ```typescript
 * @Injectable()
 * export class UserService {
 *   constructor(private readonly userRepository: UserRepository) {}
 * }
 * ```
 *
 * No need to import TypeOrmModule or PersistenceModule in feature modules!
 */
@Global()
@Module({
  imports: [
    // Register all entities in one place
    TypeOrmModule.forFeature([
      // Identity (2 entities)
      UserEntity,
      SessionEntity,

      // System (4 entities)
      FieldPropertyEntity,
      SystemParameterEntity,
      ProfileNumberEntity,
      AuditLogEntity,

      // Reference Data (2 entities)
      CountryEntity,
      PublicHolidayEntity,

      // Organization (6 entities)
      CompanyEntity,
      BranchEntity,
      AgentEntity,
      ContactEntity,
      TrCodeEntity,
      TrCodeAccountEntity,
      TrCodeClientEntity,

      // Account (5 entities)
      AccountGroupEntity,
      AccountEntity,
      ClientEntity,
      ClientAccountEntity,
      AccountRequestEntity,

      // Instrument (3 entities)
      InstrumentEntity,
      PriceEntity,
      CurrencyEntity,

      // Holdings (5 entities)
      AccountHoldingEntity,
      AccountBalanceEntity,
      AccountMovementEntity,
      CurrencyRateEntity,
      CorporateActionEntity,

      // Portfolio (3 entities)
      PortfolioEntity,
      PortfolioDetailEntity,
      GoalEntity,

      // Questionnaire (4 entities)
      QuestionEntity,
      QuestionConditionEntity,
      QuestionSubmissionEntity,
      QuestionAnswerEntity,

      // Import (11 entities)
      ImportBatchEntity,
      ImportBatchDetailEntity,
      ImpAccBalanceEntity,
      ImpAccHoldingEntity,
      ImpAccMovementEntity,
      ImpAccountEntity,
      ImpAccSettlementEntity,
      ImpAgentEntity,
      ImpClientEntity,
      ImpExchRateEntity,
      ImpInstrumentEntity,

      // Authorization (2 entities)
      RoleEntity,
      RolePermissionEntity,

      // Files (1 entity)
      FileAttachmentEntity,
    ]),
  ],
  providers: [
    // ========================================================================
    // IDENTITY REPOSITORIES
    // ========================================================================
    UsersRelationalRepository,
    SessionRepositoryImpl,
    UserRepositoryAdapter,
    {
      provide: UserRepository,
      useExisting: UsersRelationalRepository,
    },
    {
      provide: USER_REPOSITORY,
      useExisting: UserRepositoryAdapter,
    },
    {
      provide: SessionRepository,
      useExisting: SessionRepositoryImpl,
    },

    // ========================================================================
    // SYSTEM REPOSITORIES
    // ========================================================================
    FieldPropertyRelationalRepository,
    SystemParameterRelationalRepository,
    {
      provide: FieldPropertyRepository,
      useExisting: FieldPropertyRelationalRepository,
    },
    {
      provide: SystemParameterRepository,
      useExisting: SystemParameterRelationalRepository,
    },

    // ========================================================================
    // ORGANIZATION REPOSITORIES
    // ========================================================================
    CompanyRelationalRepository,
    BranchRelationalRepository,
    AgentRelationalRepository,
    {
      provide: CompanyRepository,
      useExisting: CompanyRelationalRepository,
    },
    {
      provide: BranchRepository,
      useExisting: BranchRelationalRepository,
    },
    {
      provide: BRANCH_REPOSITORY,
      useExisting: BranchRelationalRepository,
    },
    {
      provide: AgentRepository,
      useExisting: AgentRelationalRepository,
    },
    {
      provide: AGENT_REPOSITORY,
      useExisting: AgentRelationalRepository,
    },
    TrCodeRelationalRepository,
    TrCodeAccountRelationalRepository,
    {
      provide: TrCodeRepository,
      useExisting: TrCodeRelationalRepository,
    },
    {
      provide: TR_CODE_REPOSITORY,
      useExisting: TrCodeRelationalRepository,
    },
    {
      provide: TrCodeAccountRepository,
      useExisting: TrCodeAccountRelationalRepository,
    },
    {
      provide: TR_CODE_ACCOUNT_REPOSITORY,
      useExisting: TrCodeAccountRelationalRepository,
    },

    // ========================================================================
    // ACCOUNT REPOSITORIES
    // ========================================================================
    AccountRelationalRepository,
    AccountGroupRelationalRepository,
    ClientRelationalRepository,
    ClientAccountRelationalRepository,
    {
      provide: AccountRepository,
      useExisting: AccountRelationalRepository,
    },
    {
      provide: ACCOUNT_REPOSITORY,
      useExisting: AccountRelationalRepository,
    },
    {
      provide: AccountGroupRepository,
      useExisting: AccountGroupRelationalRepository,
    },
    {
      provide: ClientRepository,
      useExisting: ClientRelationalRepository,
    },
    {
      provide: CLIENT_REPOSITORY,
      useExisting: ClientRelationalRepository,
    },
    {
      provide: ClientAccountRepository,
      useExisting: ClientAccountRelationalRepository,
    },

    // ========================================================================
    // INSTRUMENT REPOSITORIES
    // ========================================================================
    InstrumentRelationalRepository,
    PriceRelationalRepository,
    CurrencyRateRelationalRepository,
    {
      provide: InstrumentRepository,
      useExisting: InstrumentRelationalRepository,
    },
    {
      provide: PriceRepository,
      useExisting: PriceRelationalRepository,
    },
    {
      provide: CurrencyRateRepository,
      useExisting: CurrencyRateRelationalRepository,
    },

    // ========================================================================
    // QUESTIONNAIRE REPOSITORIES
    // ========================================================================
    QuestionRelationalRepository,
    SubmissionRelationalRepository,
    {
      provide: QUESTION_REPOSITORY,
      useExisting: QuestionRelationalRepository,
    },
    {
      provide: SUBMISSION_REPOSITORY,
      useExisting: SubmissionRelationalRepository,
    },

    // ========================================================================
    // HOLDINGS REPOSITORIES
    // ========================================================================
    AccountHoldingRelationalRepository,
    AccountMovementRelationalRepository,
    AccountBalanceRelationalRepository,
    {
      provide: AccountHoldingRepository,
      useExisting: AccountHoldingRelationalRepository,
    },
    {
      provide: ACCOUNT_HOLDING_REPOSITORY,
      useExisting: AccountHoldingRelationalRepository,
    },
    {
      provide: AccountMovementRepository,
      useExisting: AccountMovementRelationalRepository,
    },
    {
      provide: ACCOUNT_MOVEMENT_REPOSITORY,
      useExisting: AccountMovementRelationalRepository,
    },
    {
      provide: AccountBalanceRepository,
      useExisting: AccountBalanceRelationalRepository,
    },
    {
      provide: ACCOUNT_BALANCE_REPOSITORY,
      useExisting: AccountBalanceRelationalRepository,
    },

    // ========================================================================
    // PORTFOLIO REPOSITORIES
    // ========================================================================
    PortfolioRelationalRepository,
    PortfolioRequestRelationalRepository,
    PortfolioDetailRelationalRepository,
    GoalRelationalRepository,
    PortfolioTemplateRelationalRepository,
    {
      provide: PORTFOLIO_REPOSITORY,
      useExisting: PortfolioRelationalRepository,
    },
    {
      provide: PORTFOLIO_REQUEST_REPOSITORY,
      useExisting: PortfolioRequestRelationalRepository,
    },
    {
      provide: PORTFOLIO_DETAIL_REPOSITORY,
      useExisting: PortfolioDetailRelationalRepository,
    },
    {
      provide: GOAL_REPOSITORY,
      useExisting: GoalRelationalRepository,
    },
    {
      provide: PORTFOLIO_TEMPLATE_REPOSITORY,
      useExisting: PortfolioTemplateRelationalRepository,
    },

    // ========================================================================
    // AUTHORIZATION REPOSITORIES
    // ========================================================================
    RoleRelationalRepository,
    {
      provide: RoleRepository,
      useExisting: RoleRelationalRepository,
    },
    {
      provide: ROLE_REPOSITORY,
      useExisting: RoleRelationalRepository,
    },

    // ========================================================================
    // FILES REPOSITORIES
    // ========================================================================
    FileAttachmentRelationalRepository,
    {
      provide: FileAttachmentRepository,
      useExisting: FileAttachmentRelationalRepository,
    },
    {
      provide: FILE_ATTACHMENT_REPOSITORY,
      useExisting: FileAttachmentRelationalRepository,
    },

    // ========================================================================
    // REFERENCE DATA REPOSITORIES
    // ========================================================================
    PublicHolidayRelationalRepository,
    {
      provide: PublicHolidayRepository,
      useExisting: PublicHolidayRelationalRepository,
    },
    {
      provide: PUBLIC_HOLIDAY_REPOSITORY,
      useExisting: PublicHolidayRelationalRepository,
    },

    // ========================================================================
    // SHARED INFRASTRUCTURE
    // ========================================================================
    SequentialIdGeneratorAdapter,
    {
      provide: ID_GENERATOR,
      useExisting: SequentialIdGeneratorAdapter,
    },
  ],
  exports: [
    // Export all repository abstracts so they can be injected in feature modules
    // Identity
    UserRepository,
    USER_REPOSITORY,
    SessionRepository,

    // System
    FieldPropertyRepository,
    SystemParameterRepository,

    // Organization
    CompanyRepository,
    BranchRepository,
    AgentRepository,
    BRANCH_REPOSITORY,
    AGENT_REPOSITORY,
    TrCodeRepository,
    TrCodeAccountRepository,
    TR_CODE_REPOSITORY,
    TR_CODE_ACCOUNT_REPOSITORY,

    // Account
    AccountRepository,
    AccountGroupRepository,
    ClientRepository,
    CLIENT_REPOSITORY,
    ClientAccountRepository,
    ACCOUNT_REPOSITORY,

    // Instrument
    InstrumentRepository,
    PriceRepository,
    CurrencyRateRepository,

    // Questionnaire
    QUESTION_REPOSITORY,
    SUBMISSION_REPOSITORY,

    // Holdings
    AccountHoldingRepository,
    ACCOUNT_HOLDING_REPOSITORY,
    AccountMovementRepository,
    ACCOUNT_MOVEMENT_REPOSITORY,
    AccountBalanceRepository,
    ACCOUNT_BALANCE_REPOSITORY,

    // Portfolio
    PORTFOLIO_REPOSITORY,
    PORTFOLIO_REQUEST_REPOSITORY,
    PORTFOLIO_DETAIL_REPOSITORY,
    GOAL_REPOSITORY,
    PORTFOLIO_TEMPLATE_REPOSITORY,

    // Authorization
    RoleRepository,
    ROLE_REPOSITORY,

    // Shared Infrastructure
    ID_GENERATOR,

    // Files
    FileAttachmentRepository,
    FILE_ATTACHMENT_REPOSITORY,

    // Reference Data
    PublicHolidayRepository,
    PUBLIC_HOLIDAY_REPOSITORY,

    // Re-export TypeOrmModule so @InjectRepository() works in feature modules
    TypeOrmModule,
  ],
})
export class PersistenceModule {}

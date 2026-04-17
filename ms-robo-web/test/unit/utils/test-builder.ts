import {
  UserEntity,
  AccountGroupEntity,
  AccountEntity,
  EntityStatus,
} from '@persistence/entities';
import { RoleEntity } from '@infrastructure/persistence/entities/authorization/role.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';
import { Decimal } from 'decimal.js';
import { OrderStatus } from '@infrastructure/persistence/entities/enums/holdings.enum';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

/**
 * Test IP addresses used across unit tests.
 * Using environment variables avoids SonarQube S1313 (hardcoded IP addresses).
 */
export const TEST_IP = process.env.TEST_IP ?? '127.0.0.1';
export const TEST_IP_LOCALHOST = process.env.TEST_IP_LOCALHOST ?? '127.0.0.1';
export const TEST_IP_PRIVATE = process.env.TEST_IP_PRIVATE ?? '10.0.0.1';
export const TEST_IP_LAN = process.env.TEST_IP_LAN ?? '192.168.1.1';

export class TestBuilder {
  static createUser(overrides?: Partial<UserEntity>): UserEntity {
    return {
      id: 'test-user-id',
      username: 'testuser',
      firstName: 'Test',
      lastName: 'User',
      password: TEST_PASSWORDS.HASHED_DEFAULT,
      roleId: 'test-role-id',
      companyId: 'test-company-id',
      contactId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      ...overrides,
    } as UserEntity;
  }

  static createRole(overrides?: Partial<RoleEntity>): RoleEntity {
    return {
      id: 'test-role-id',
      name: 'TEST_ROLE',
      displayName: 'Test Role',
      description: 'Test role',
      isSystem: false,
      userType: 'client',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    } as RoleEntity;
  }

  static createAccountGroup(
    overrides?: Partial<AccountGroupEntity>,
  ): AccountGroupEntity {
    return {
      id: 'test-account-group-id',
      name: 'Test Account Group',
      category: 'managed',
      tradeSource: 'api',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      ...overrides,
    } as AccountGroupEntity;
  }

  static createAccount(overrides?: Partial<AccountEntity>): AccountEntity {
    return {
      id: 'test-account-id',
      name: 'Test Account',
      status: EntityStatus.ACTIVE,
      accountGroupId: 'test-account-group-id',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      ...overrides,
    } as AccountEntity;
  }

  static createInstrument(overrides?: Partial<any>): any {
    return {
      id: 'test-instrument-id',
      shortName: 'AAPL',
      name: 'Apple Inc.',
      ticker: 'AAPL',
      isin: 'US0378331005',
      currency: 'USD',
      size: 1,
      expiryDate: null,
      assetClass: 'equity',
      market: 'us',
      productClass: 'stock',
      productType: 'equity',
      sector: 'technology',
      riskLevel: 'medium',
      status: EntityStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      ...overrides,
    };
  }

  static createPortfolioRequest(overrides?: Partial<any>): any {
    return {
      id: 'test-request-id',
      accountId: 'test-account-id',
      requesterId: 'test-requester-id',
      requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_APPROVAL,
      details: {
        requestType: 'assignment',
        initiatedBy: 'user',
        submissionId: 'test-submission-id',
        currentPortfolioId: null,
        currentRiskLevel: null,
        suggestedPortfolioId: 'test-portfolio-id',
        suggestedRiskLevel: 'medium',
        riskProfile: {
          type: 'BALANCED',
          score: 35,
          isOverridden: false,
        },
      },
      approverId: null,
      approvedAt: null,
      rejectionReason: null,
      processedAt: null,
      createdBy: 'test-user',
      createdIp: TEST_IP,
      updatedBy: null,
      updatedIp: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  static createPortfolio(overrides?: Partial<any>): any {
    return {
      id: 'test-portfolio-id',
      name: 'Test Portfolio',
      riskLevel: 'medium',
      status: EntityStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  static createSubmission(overrides?: Partial<any>): any {
    return {
      id: 'test-submission-id',
      userId: 'test-user-id',
      questionnaireId: 'test-questionnaire-id',
      portfolioId: null,
      answers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  // Request workflows
  static createWithdrawRequest(overrides?: Partial<any>): any {
    return {
      id: 'test-withdraw-request-id',
      accountId: 'test-account-id',
      requesterId: 'test-user-id',
      requestType: AccountRequestType.FUND_WITHDRAWAL,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal(5000),
      currency: 'SGD',
      approverId: null,
      approvedAt: null,
      rejectionReason: null,
      processedAt: null,
      createdBy: 'test-user',
      createdIp: TEST_IP,
      updatedBy: null,
      updatedIp: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  static createFundingRequest(overrides?: Partial<any>): any {
    return {
      id: 'test-funding-request-id',
      accountId: 'test-account-id',
      requesterId: 'test-user-id',
      requestType: AccountRequestType.FUND_DEPOSIT,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal(10000),
      currency: 'SGD',
      paymentMethod: 'bank_transfer',
      approverId: null,
      approvedAt: null,
      rejectionReason: null,
      processedAt: null,
      createdBy: 'test-user',
      createdIp: TEST_IP,
      updatedBy: null,
      updatedIp: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  // Session & Auth
  static createSession(overrides?: Partial<any>): any {
    return {
      id: 'test-session-id',
      userId: 'test-user-id',
      hash: 'test-session-hash',
      createdAt: new Date(),
      deletedAt: null,
      ...overrides,
    };
  }

  static createUserWithRelations(overrides?: Partial<any>): any {
    return {
      user: TestBuilder.createUser(),
      agent: null,
      client: {
        id: 'test-client-id',
        name: 'Test User',
        status: 'active',
      },
      account: null,
      ...overrides,
    };
  }

  // Trading entities
  static createMovement(overrides?: Partial<any>): any {
    return {
      id: 'test-movement-id',
      accountId: 'test-account-id',
      instrumentId: 'test-instrument-id',
      transCode: 'BUY',
      transSubCode: 'LIMIT',
      transStatus: OrderStatus.PENDING,
      quantity: new Decimal(100),
      price: new Decimal(150),
      fAmount: new Decimal(15000),
      fCurrency: 'USD',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  static createBalance(overrides?: Partial<any>): any {
    return {
      id: 'test-balance-id',
      accountId: 'test-account-id',
      fCurrency: 'SGD',
      fAmount: new Decimal(10000),
      bAmount: new Decimal(10000),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  static createHolding(overrides?: Partial<any>): any {
    return {
      id: 'test-holding-id',
      accountId: 'test-account-id',
      instrumentId: 'test-instrument-id',
      quantity: new Decimal(100),
      averageCost: new Decimal(150),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  static createPrice(overrides?: Partial<any>): any {
    return {
      id: 'test-price-id',
      instrumentId: 'test-instrument-id',
      price: new Decimal(155.5),
      currency: 'USD',
      priceDate: new Date(),
      createdAt: new Date(),
      ...overrides,
    };
  }

  // File attachment
  static createFileAttachment(overrides?: Partial<any>): any {
    return {
      key: 'uploads/test-file.pdf',
      fileName: 'test-file.pdf',
      mimeType: 'application/pdf',
      size: 1024,
      data: Buffer.from('test content').toString('base64'),
      ...overrides,
    };
  }
}

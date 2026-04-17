import { Test, TestingModule } from '@nestjs/testing';
import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { DataSource, DataSourceOptions } from 'typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import * as bcrypt from 'bcryptjs';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { IdentityModule } from '@presentation/modules/identity.module';
import { PersistenceModule } from '@persistence/persistence.module';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';
import { WithdrawRequestModule } from '@presentation/modules/withdraw-request.module';
import {
  AccountRequestStatus,
  AccountRequestType,
  WithdrawalMethod,
  RedemptionType,
} from '@persistence/entities/enums';

import { authConfig, appConfig } from '@infrastructure/config';
import { databaseConfig } from '@persistence/config';
import {
  generateTestId,
  resetTestIdCounters,
  syncProfileNumbers,
  seedTestRoles,
  TestRoleIds,
  EntityTypes,
} from './helpers/test-id-generator';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

describe('Withdraw Request E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // System Administrator - can approve/reject/process requests
  const ADMIN_USER = {
    username: 'admin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'System',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  };

  // Back Office User - can approve/reject/process requests
  const BACK_OFFICE_USER = {
    username: 'backoffice',
    password: E2E_PASSWORDS.BACK_OFFICE,
    firstName: 'BackOffice',
    lastName: 'User',
    roleId: TestRoleIds.BACK_OFFICE_USER,
  };

  // Regular User - can create and manage their own requests
  const REGULAR_USER = {
    username: 'regularuser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Regular',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  // Another Regular User - for testing cross-user access
  const ANOTHER_USER = {
    username: 'anotheruser',
    password: E2E_PASSWORDS.ANOTHER,
    firstName: 'Another',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  let adminToken: string;
  let backOfficeToken: string;
  let regularUserToken: string;
  let anotherUserToken: string;

  let _regularUserId: string;
  let _anotherUserId: string;

  // Test account and holding IDs
  let testAccountId: string;
  let testHoldingId: string;
  let testInstrumentId: string;
  let testAccountGroupId: string;
  let testCompanyId: string;

  // Helper to create a unique test account
  const createTestAccount = async (suffix: string): Promise<string> => {
    const accountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        accountId,
        `Test Account ${suffix}`,
        'active',
        testAccountGroupId,
        'system',
      ],
    );
    return accountId;
  };

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [authConfig, appConfig, databaseConfig],
          ignoreEnvFile: false,
        }),
        EventEmitterModule.forRoot(),
        TypeOrmModule.forRootAsync({
          useClass: TypeOrmConfigService,
          dataSourceFactory: async (options: DataSourceOptions | undefined) => {
            if (!options) {
              throw new Error('DataSource options are required');
            }
            const testOptions: DataSourceOptions = {
              ...options,
              logging: false,
              synchronize: true,
              dropSchema: true,
            };
            return new DataSource(testOptions).initialize();
          },
        }),
        PersistenceModule,
        IdentityModule,
        WithdrawRequestModule,
      ],
      providers: [
        {
          provide: APP_GUARD,
          useClass: JwtAuthGuard,
        },
        {
          provide: APP_FILTER,
          useClass: DomainExceptionFilter,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    app.useGlobalInterceptors(
      new ClassSerializerInterceptor(app.get(Reflector)),
    );

    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
    });

    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company FIRST (required for users)
    testCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $3, NOW())`,
      [testCompanyId, 'Test Company', 'system'],
    );

    // Create test account group SECOND (required for accounts)
    testAccountGroupId = generateTestId(EntityTypes.ACCOUNT_GROUP);
    await dataSource.query(
      `INSERT INTO "account_groups" (id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $3, NOW())`,
      [testAccountGroupId, 'Test Account Group', 'system'],
    );

    // Create test users with hashed passwords (after company is created)
    const users = [ADMIN_USER, BACK_OFFICE_USER, REGULAR_USER, ANOTHER_USER];

    for (const user of users) {
      const userId = generateTestId(EntityTypes.USER);
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await dataSource.query(
        `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          userId,
          user.username,
          hashedPassword,
          user.firstName,
          user.lastName,
          user.roleId,
          testCompanyId,
        ],
      );

      if (user.username === REGULAR_USER.username) {
        _regularUserId = userId;
      } else if (user.username === ANOTHER_USER.username) {
        _anotherUserId = userId;
      }
    }

    // Create test account
    testAccountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [testAccountId, 'Test Account', 'active', testAccountGroupId, 'system'],
    );

    // Create test instrument
    testInstrumentId = generateTestId(EntityTypes.INSTRUMENT);
    await dataSource.query(
      `INSERT INTO "instruments" (id, short_name, name, status, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [testInstrumentId, 'AAPL', 'Apple Inc.', 'active', 'system'],
    );

    // Create test holding
    testHoldingId = generateTestId(EntityTypes.ACCOUNT_HOLDING);
    await dataSource.query(
      `INSERT INTO "account_holdings" (
        id, account_id, instrument_id, quantity, f_currency, b_currency,
        fb_curr_rate, f_last_done_price, b_last_done_price,
        created_by, created_at, updated_by, updated_at, last_biz_date, trade_source
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), $10, NOW(), NOW(), $11)`,
      [
        testHoldingId,
        testAccountId,
        testInstrumentId,
        100,
        'USD',
        'USD',
        1,
        150,
        150,
        'system',
        'internal',
      ],
    );

    // Login all users and get tokens
    const loginAndGetToken = async (username: string, password: string) => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username, password });
      return response.body.token;
    };

    adminToken = await loginAndGetToken(
      ADMIN_USER.username,
      ADMIN_USER.password,
    );
    backOfficeToken = await loginAndGetToken(
      BACK_OFFICE_USER.username,
      BACK_OFFICE_USER.password,
    );
    regularUserToken = await loginAndGetToken(
      REGULAR_USER.username,
      REGULAR_USER.password,
    );
    anotherUserToken = await loginAndGetToken(
      ANOTHER_USER.username,
      ANOTHER_USER.password,
    );

    // Sync profile_numbers to prevent ID conflicts with server-generated IDs
    await syncProfileNumbers(dataSource);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  // ============================================================================
  // FUND WITHDRAWAL TESTS
  // ============================================================================
  describe('Fund Withdrawal', () => {
    describe('POST /api/v1/withdraw-requests/fund-withdrawal', () => {
      const validFundWithdrawal = {
        amount: 1000.5,
        currency: 'USD',
        bankAccountNumber: '1234567890',
        bankName: 'United Overseas Bank',
        bankCode: 'UOVBSGSG',
        beneficiaryName: 'John Doe',
        withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        purpose: 'Personal expenses',
      };

      it('should create a fund withdrawal request successfully', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ ...validFundWithdrawal, accountId: testAccountId })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.status).toBe(AccountRequestStatus.DRAFT);
        expect(response.body.message).toContain('successfully');
      });

      it('should return 400 for invalid amount (negative)', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            ...validFundWithdrawal,
            accountId: testAccountId,
            amount: -100,
          })
          .expect(400);
      });

      it('should return 400 for missing required fields', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: testAccountId,
            amount: 1000,
            // Missing currency and bank details
          })
          .expect(400);
      });

      it('should return 400 for invalid currency code', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            ...validFundWithdrawal,
            accountId: testAccountId,
            currency: 'INVALID',
          })
          .expect(400);
      });

      it('should return 401 without authentication', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .send({ ...validFundWithdrawal, accountId: testAccountId })
          .expect(401);
      });
    });
  });

  // ============================================================================
  // INVESTMENT REDEMPTION TESTS
  // ============================================================================
  describe('Investment Redemption', () => {
    describe('POST /api/v1/withdraw-requests/investment-redemption', () => {
      it('should create an investment redemption request successfully', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/investment-redemption')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: testAccountId,
            holdingId: testHoldingId,
            instrumentId: testInstrumentId,
            instrumentCode: 'AAPL',
            instrumentName: 'Apple Inc.',
            quantity: 50,
            redemptionType: RedemptionType.PARTIAL,
            settlementCurrency: 'USD',
            estimatedValue: 7500,
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.status).toBe(AccountRequestStatus.DRAFT);
      });

      it('should return 422 for quantity exceeding available holdings', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/investment-redemption')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: testAccountId,
            holdingId: testHoldingId,
            instrumentId: testInstrumentId,
            instrumentCode: 'AAPL',
            instrumentName: 'Apple Inc.',
            quantity: 500, // More than available (100)
            redemptionType: RedemptionType.PARTIAL,
            settlementCurrency: 'USD',
          })
          .expect(422); // Domain validation error (InsufficientHoldingsError)
      });

      it('should return 404 for invalid holding ID', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/investment-redemption')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: testAccountId,
            holdingId: '00000000-0000-0000-0000-000000000000',
            instrumentId: testInstrumentId,
            instrumentCode: 'AAPL',
            instrumentName: 'Apple Inc.',
            quantity: 10,
            redemptionType: RedemptionType.PARTIAL,
            settlementCurrency: 'USD',
          })
          .expect(404); // HoldingNotFoundError
      });
    });
  });

  // ============================================================================
  // REQUEST CANCELLATION TESTS
  // ============================================================================
  describe('Request Cancellation', () => {
    let requestToCancel: string;
    let cancelTestAccountId: string;

    beforeAll(async () => {
      // Create a unique account for cancellation tests
      cancelTestAccountId = await createTestAccount('CANCEL');

      // Create a request to cancel
      const response = await request(app.getHttpServer())
        .post('/api/v1/withdraw-requests/fund-withdrawal')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: cancelTestAccountId,
          amount: 500,
          currency: 'USD',
          bankAccountNumber: '9876543210',
          bankName: 'Test Bank',
          bankCode: 'TESTBANK',
          beneficiaryName: 'Jane Doe',
          withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        });

      requestToCancel = response.body.id;
    });

    describe('POST /api/v1/withdraw-requests/request-cancellation', () => {
      it('should create a cancellation request for own request', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/request-cancellation')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: cancelTestAccountId,
            originalRequestId: requestToCancel,
            cancellationReason: 'Changed my mind',
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.status).toBe(AccountRequestStatus.DRAFT);
      });

      it('should return 404 for cancelling non-existent request', () => {
        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/request-cancellation')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: cancelTestAccountId,
            originalRequestId: '00000000-0000-0000-0000-000000000000',
            cancellationReason: 'Test cancellation',
          })
          .expect(404); // OriginalRequestNotFoundError
      });

      it('should return 400 when trying to cancel another user request', async () => {
        // Create a request with another user
        const otherRequest = await request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .set('Authorization', `Bearer ${anotherUserToken}`)
          .send({
            accountId: testAccountId,
            amount: 200,
            currency: 'USD',
            bankAccountNumber: '1111111111',
            bankName: 'Other Bank',
            bankCode: 'OTHERBNK',
            beneficiaryName: 'Other User',
            withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
          });

        return request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/request-cancellation')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: testAccountId,
            originalRequestId: otherRequest.body.id,
            cancellationReason: 'Trying to cancel another user request',
          })
          .expect(400);
      });
    });
  });

  // ============================================================================
  // APPROVAL WORKFLOW TESTS
  // ============================================================================
  describe('Approval Workflow', () => {
    let requestId: string;
    let _requestCode: string;
    let approvalAccountId: string;
    let testCounter = 0;

    beforeEach(async () => {
      // Create a unique account for each test to avoid duplicate request issues
      testCounter++;
      approvalAccountId = await createTestAccount(`APPR${testCounter}`);

      // Create a fresh request for each test
      const response = await request(app.getHttpServer())
        .post('/api/v1/withdraw-requests/fund-withdrawal')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: approvalAccountId,
          amount: 750,
          currency: 'USD',
          bankAccountNumber: '5555555555',
          bankName: 'Workflow Bank',
          bankCode: 'WORKBANK',
          beneficiaryName: 'Test User',
          withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        });

      requestId = response.body.id;
      _requestCode = response.body.code;
    });

    describe('POST /api/v1/withdraw-requests/:id/submit', () => {
      it('should submit a draft request for approval', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.previousStatus).toBe(AccountRequestStatus.DRAFT);
        expect(response.body.currentStatus).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
      });

      it('should not allow submitting an already submitted request', async () => {
        // First submit
        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);

        // Try to submit again - should fail with InvalidStatusTransitionError (422)
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(422);
      });
    });

    describe('POST /api/v1/withdraw-requests/:id/approve', () => {
      beforeEach(async () => {
        // Submit the request first
        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);
      });

      it('should allow admin to approve a pending request', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ notes: 'Approved by admin' })
          .expect(200);

        expect(response.body.previousStatus).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
        expect(response.body.currentStatus).toBe(AccountRequestStatus.APPROVED);
      });

      it('should allow back office user to approve a pending request', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({})
          .expect(200);

        expect(response.body.currentStatus).toBe(AccountRequestStatus.APPROVED);
      });

      it('should return 403 for regular user trying to approve', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({})
          .expect(403);
      });
    });

    describe('POST /api/v1/withdraw-requests/:id/reject', () => {
      beforeEach(async () => {
        // Submit the request first
        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);
      });

      it('should allow admin to reject a pending request with reason', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason: 'Insufficient documentation' })
          .expect(200);

        expect(response.body.previousStatus).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
        expect(response.body.currentStatus).toBe(AccountRequestStatus.REJECTED);
      });

      it('should return 400 when rejection reason is missing', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({})
          .expect(400);
      });

      it('should return 403 for regular user trying to reject', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ rejectionReason: 'Not authorized' })
          .expect(403);
      });
    });

    describe('POST /api/v1/withdraw-requests/:id/cancel', () => {
      it('should allow user to cancel their own draft request', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/cancel`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.currentStatus).toBe(
          AccountRequestStatus.CANCELLED,
        );
      });

      it('should allow user to cancel their own pending approval request', async () => {
        // Submit first
        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);

        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/cancel`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.currentStatus).toBe(
          AccountRequestStatus.CANCELLED,
        );
      });

      it('should not allow cancelling an already approved request', async () => {
        // Submit and approve
        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);

        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({});

        // Try to cancel - should fail with RequestNotCancellableError (422)
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/cancel`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(422);
      });

      it('should not allow another user to cancel the request', async () => {
        // Another user trying to cancel - should get UnauthorizedCancellationError (403)
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/cancel`)
          .set('Authorization', `Bearer ${anotherUserToken}`)
          .expect(403);
      });
    });

    describe('POST /api/v1/withdraw-requests/:id/process', () => {
      beforeEach(async () => {
        // Submit and approve the request
        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);

        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({});
      });

      it('should allow admin to process an approved request', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/process`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.previousStatus).toBe(
          AccountRequestStatus.APPROVED,
        );
        expect(response.body.currentStatus).toBe(
          AccountRequestStatus.COMPLETED,
        );
      });

      it('should return 403 for regular user trying to process', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${requestId}/process`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });
    });
  });

  // ============================================================================
  // GET REQUESTS TESTS
  // ============================================================================
  describe('Get Requests', () => {
    let createdRequestId: string;
    let getTestAccountId: string;

    beforeAll(async () => {
      // Create a unique account for get tests
      getTestAccountId = await createTestAccount('GET');

      // Create a request for retrieval tests
      const response = await request(app.getHttpServer())
        .post('/api/v1/withdraw-requests/fund-withdrawal')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: getTestAccountId,
          amount: 999,
          currency: 'USD',
          bankAccountNumber: '7777777777',
          bankName: 'Get Test Bank',
          bankCode: 'GETBANK',
          beneficiaryName: 'Get Test User',
          withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        });

      createdRequestId = response.body.id;
    });

    describe('GET /api/v1/withdraw-requests/:id', () => {
      it('should get a request by ID', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/withdraw-requests/${createdRequestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.id).toBe(createdRequestId);
        expect(response.body.amount).toBe('999');
        expect(response.body.currency).toBe('USD');
        expect(response.body.status).toBe(AccountRequestStatus.DRAFT);
        expect(response.body).toHaveProperty('statusDisplayName');
      });

      it('should return 404 for non-existent request', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(404); // WithdrawRequestNotFoundError
      });

      it('should return 401 without authentication', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/withdraw-requests/${createdRequestId}`)
          .expect(401);
      });
    });

    describe('GET /api/v1/withdraw-requests', () => {
      it('should list requests for authenticated user', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('total');
        expect(response.body).toHaveProperty('page');
        expect(response.body).toHaveProperty('limit');
        expect(response.body).toHaveProperty('totalPages');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should filter by status', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests')
          .query({ status: AccountRequestStatus.DRAFT })
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        response.body.data.forEach((req: any) => {
          expect(req.status).toBe(AccountRequestStatus.DRAFT);
        });
      });

      it('should filter by request type', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests')
          .query({ requestType: AccountRequestType.FUND_WITHDRAWAL })
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        response.body.data.forEach((req: any) => {
          expect(req.requestType).toBe(AccountRequestType.FUND_WITHDRAWAL);
        });
      });

      it('should support pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests')
          .query({ page: 1, limit: 5 })
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(5);
        expect(response.body.data.length).toBeLessThanOrEqual(5);
      });
    });

    describe('GET /api/v1/withdraw-requests/pending-approvals', () => {
      beforeAll(async () => {
        // Create and submit a request for pending approvals
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/withdraw-requests/fund-withdrawal')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            accountId: testAccountId,
            amount: 888,
            currency: 'USD',
            bankAccountNumber: '8888888888',
            bankName: 'Pending Bank',
            bankCode: 'PENDBANK',
            beneficiaryName: 'Pending User',
            withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
          });

        await request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${createResponse.body.id}/submit`)
          .set('Authorization', `Bearer ${regularUserToken}`);
      });

      it('should list pending approvals for admin', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);

        // All returned requests should be pending approval
        response.body.data.forEach((req: any) => {
          expect(req.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
        });
      });

      it('should list pending approvals for back office user', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
      });

      it('should return 403 for regular user accessing pending approvals', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });
    });
  });

  // ============================================================================
  // COMPLETE WORKFLOW E2E TEST
  // ============================================================================
  describe('Complete Workflow E2E', () => {
    let workflowAccountId: string;

    beforeAll(async () => {
      // Create a unique account for workflow tests to avoid duplicate request errors
      workflowAccountId = await createTestAccount('WORKFLOW');
    });

    it('should complete full fund withdrawal workflow: create -> submit -> approve -> process', async () => {
      // Step 1: Create request
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/withdraw-requests/fund-withdrawal')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: workflowAccountId,
          amount: 1500,
          currency: 'USD',
          bankAccountNumber: '1234567890',
          bankName: 'Complete Workflow Bank',
          bankCode: 'COMPBANK',
          beneficiaryName: 'Complete User',
          withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        })
        .expect(201);

      const requestId = createResponse.body.id;
      expect(createResponse.body.status).toBe(AccountRequestStatus.DRAFT);

      // Step 2: Submit for approval
      const submitResponse = await request(app.getHttpServer())
        .post(`/api/v1/withdraw-requests/${requestId}/submit`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(submitResponse.body.currentStatus).toBe(
        AccountRequestStatus.PENDING_APPROVAL,
      );

      // Step 3: Approve
      const approveResponse = await request(app.getHttpServer())
        .post(`/api/v1/withdraw-requests/${requestId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ notes: 'Looks good, approved!' })
        .expect(200);

      expect(approveResponse.body.currentStatus).toBe(
        AccountRequestStatus.APPROVED,
      );

      // Step 4: Process
      const processResponse = await request(app.getHttpServer())
        .post(`/api/v1/withdraw-requests/${requestId}/process`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(processResponse.body.currentStatus).toBe(
        AccountRequestStatus.COMPLETED,
      );

      // Step 5: Verify final state
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/withdraw-requests/${requestId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(getResponse.body.status).toBe(AccountRequestStatus.COMPLETED);
      expect(getResponse.body.processedAt).toBeDefined();
      expect(getResponse.body.approvedAt).toBeDefined();
    });

    it('should complete rejection workflow: create -> submit -> reject', async () => {
      // Create a separate account for rejection test
      const rejectionAccountId = await createTestAccount('REJECT');

      // Step 1: Create request
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/withdraw-requests/fund-withdrawal')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: rejectionAccountId,
          amount: 100000, // Large amount
          currency: 'USD',
          bankAccountNumber: '0000000000',
          bankName: 'Rejection Bank',
          bankCode: 'REJBANK',
          beneficiaryName: 'Rejected User',
          withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        })
        .expect(201);

      const requestId = createResponse.body.id;

      // Step 2: Submit for approval
      await request(app.getHttpServer())
        .post(`/api/v1/withdraw-requests/${requestId}/submit`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      // Step 3: Reject
      const rejectResponse = await request(app.getHttpServer())
        .post(`/api/v1/withdraw-requests/${requestId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ rejectionReason: 'Amount exceeds policy limits' })
        .expect(200);

      expect(rejectResponse.body.currentStatus).toBe(
        AccountRequestStatus.REJECTED,
      );

      // Step 4: Verify final state
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/withdraw-requests/${requestId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(getResponse.body.status).toBe(AccountRequestStatus.REJECTED);
      expect(getResponse.body.rejectionReason).toBe(
        'Amount exceeds policy limits',
      );
    });
  });
});

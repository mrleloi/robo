import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, Reflector } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { DataSource, DataSourceOptions } from 'typeorm';

import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { PersistenceModule } from '@persistence/persistence.module';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { IdentityModule } from '@presentation/modules/identity.module';
import { PortfolioRequestModule } from '@presentation/modules/portfolio-request.module';
import { QuestionnaireModule } from '@presentation/modules/questionnaire.module';

import { appConfig, authConfig } from '@infrastructure/config';
import { databaseConfig } from '@persistence/config';
import {
  EntityTypes,
  generateTestId,
  resetTestIdCounters,
  syncProfileNumbers,
  seedTestRoles,
  TestRoleIds,
} from './helpers/test-id-generator';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

describe('Portfolio Request E2E Tests', () => {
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

  // Trading Representative - can create admin requests and approve
  const TRADER_USER = {
    username: 'trader',
    password: E2E_PASSWORDS.TRADER,
    firstName: 'Trading',
    lastName: 'Rep',
    roleId: TestRoleIds.TRADING_REPRESENTATIVE,
  };

  // Regular User - can create and confirm requests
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

  let traderToken: string;
  let regularUserToken: string;
  let anotherUserToken: string;

  let regularUserId: string;
  let anotherUserId: string;

  // Test data IDs
  let testCompanyId: string;
  let testAccountId: string; // For user-initiated tests
  let testAccountId2: string; // For admin-initiated tests
  let testAccountId3: string; // For 403/authorization tests
  let testAccountId4: string; // For approval workflow tests
  let testAccountId5: string; // For complete workflow E2E tests
  let testAccountGroupId: string;
  let testPortfolioId: string;
  let testPortfolio2Id: string;
  let testPortfolio3Id: string; // For admin-initiated tests (with linked submission)
  let testSubmissionId: string;
  let testSubmissionId3: string; // Submission for testAccountId3
  let testSubmissionForPortfolio3Id: string; // Submission linked to testPortfolio3Id
  let testQuestionId1: string;
  let testQuestionId2: string;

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
        PortfolioRequestModule,
        QuestionnaireModule,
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

    // Create test company FIRST (users require company_id)
    testCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $3, NOW())`,
      [testCompanyId, 'Test Company', 'system'],
    );

    // Create test users with hashed passwords
    const users = [ADMIN_USER, TRADER_USER, REGULAR_USER, ANOTHER_USER];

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
        regularUserId = userId;
      } else if (user.username === ANOTHER_USER.username) {
        anotherUserId = userId;
      }
    }

    // Create test account group
    testAccountGroupId = generateTestId(EntityTypes.ACCOUNT_GROUP);
    await dataSource.query(
      `INSERT INTO "account_groups" (id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $3, NOW())`,
      [testAccountGroupId, 'Test Account Group', 'system'],
    );

    // Create test account
    testAccountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [testAccountId, 'Test Account', 'active', testAccountGroupId, 'system'],
    );

    // Create second test account for admin-initiated tests (to avoid duplicate pending request conflicts)
    testAccountId2 = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testAccountId2,
        'Test Account 2',
        'active',
        testAccountGroupId,
        'system',
      ],
    );

    // Create third test account for 403 tests (will never have pending requests)
    testAccountId3 = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testAccountId3,
        'Test Account 3',
        'active',
        testAccountGroupId,
        'system',
      ],
    );

    // Create fourth test account for approval workflow tests
    testAccountId4 = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testAccountId4,
        'Test Account 4',
        'active',
        testAccountGroupId,
        'system',
      ],
    );

    // Create fifth test account for complete workflow E2E tests
    testAccountId5 = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testAccountId5,
        'Test Account 5',
        'active',
        testAccountGroupId,
        'system',
      ],
    );

    // Create test portfolios
    testPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testPortfolioId,
        'Balanced Portfolio',
        testCompanyId,
        'medium',
        'system',
      ],
    );

    testPortfolio2Id = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testPortfolio2Id,
        'Conservative Portfolio',
        testCompanyId,
        'low',
        'system',
      ],
    );

    // Create third portfolio for admin-initiated tests (will have linked submission)
    testPortfolio3Id = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testPortfolio3Id,
        'Aggressive Portfolio',
        testCompanyId,
        'high',
        'system',
      ],
    );

    // Create test questions with answer options for scoring
    testQuestionId1 = generateTestId(EntityTypes.QUESTION);
    await dataSource.query(
      `INSERT INTO "questions" (id, company_id, name, display_name, question_detail, answer_type, sequence, answer_options, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testQuestionId1,
        testCompanyId,
        'Risk Tolerance',
        'Risk Tolerance',
        'What is your risk tolerance?',
        'SINGLE',
        1,
        JSON.stringify([
          { label: 'High', value: 'high', score: 10 },
          { label: 'Medium', value: 'medium', score: 35 },
          { label: 'Low', value: 'low', score: 50 },
        ]),
        'system',
      ],
    );

    testQuestionId2 = generateTestId(EntityTypes.QUESTION);
    await dataSource.query(
      `INSERT INTO "questions" (id, company_id, name, display_name, question_detail, answer_type, sequence, answer_options, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testQuestionId2,
        testCompanyId,
        'Investment Horizon',
        'Investment Horizon',
        'What is your investment horizon?',
        'SINGLE',
        2,
        JSON.stringify([
          { label: 'Long term', value: 'long', score: 5 },
          { label: 'Medium term', value: 'medium', score: 20 },
          { label: 'Short term', value: 'short', score: 40 },
        ]),
        'system',
      ],
    );

    // Create test question submission
    testSubmissionId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, account_id, question_goal, answer_date, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
      [
        testSubmissionId,
        regularUserId,
        testAccountId,
        'RISK_PROFILE',
        'system',
      ],
    );

    // Create submission for testAccountId3 (for 403 tests)
    testSubmissionId3 = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, account_id, question_goal, answer_date, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
      [
        testSubmissionId3,
        regularUserId,
        testAccountId3,
        'RISK_PROFILE',
        'system',
      ],
    );

    // Create submission linked to testPortfolio3Id (for admin-initiated tests)
    testSubmissionForPortfolio3Id = generateTestId(
      EntityTypes.QUESTION_SUBMISSION,
    );
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, account_id, question_goal, answer_date, portfolio_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, $6, NOW(), $6, NOW())`,
      [
        testSubmissionForPortfolio3Id,
        regularUserId,
        testAccountId2,
        'RISK_PROFILE',
        testPortfolio3Id, // Link to portfolio3
        'system',
      ],
    );

    // Create some initial answers for the submission linked to portfolio3
    const answerId1 = generateTestId(EntityTypes.QUESTION_ANSWER);
    await dataSource.query(
      `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        answerId1,
        testSubmissionForPortfolio3Id,
        testQuestionId1,
        'high',
        'system',
      ],
    );

    const answerId2 = generateTestId(EntityTypes.QUESTION_ANSWER);
    await dataSource.query(
      `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        answerId2,
        testSubmissionForPortfolio3Id,
        testQuestionId2,
        'long',
        'system',
      ],
    );

    // Login all users and get tokens
    const loginAndGetToken = async (username: string, password: string) => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username, password });
      return response.body.token;
    };

    traderToken = await loginAndGetToken(
      TRADER_USER.username,
      TRADER_USER.password,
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
  // NOTE: User-initiated portfolio request flow was removed.
  // Users now submit questionnaires which auto-creates portfolio requests.
  // The POST /api/v1/portfolio-requests endpoint requires TradingRepresentative role.
  // ============================================================================

  // ============================================================================
  // ADMIN-INITIATED PORTFOLIO REQUEST TESTS (Trader creates request with new answers)
  // ============================================================================
  describe('Admin-Initiated Portfolio Request', () => {
    describe('POST /api/v1/portfolio-requests (trader with answers)', () => {
      it('should create an admin-initiated request that requires user confirmation', async () => {
        // Cancel any pending requests on testAccountId2 for this test
        await dataSource.query(
          `UPDATE "account_requests" SET status = 'cancelled'
           WHERE account_id = $1 AND status IN ('draft', 'pending_approval', 'pending_user_confirmation', 'approved', 'processing')`,
          [testAccountId2],
        );

        const response = await request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .send({
            targetUserId: regularUserId,
            accountId: testAccountId2,
            portfolioId: testPortfolio3Id, // Current portfolio (has linked submission)
            suggestedPortfolioId: testPortfolio2Id, // New portfolio to change to
            reason: 'Risk profile reassessment',
            answers: [
              { questionId: testQuestionId1, answer: 'low' }, // Conservative answer
              { questionId: testQuestionId2, answer: 'short' }, // Short term
            ],
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.status).toBe(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        );
        expect(response.body.details.initiatedBy).toBe('admin');
        expect(response.body.details.targetUserId).toBe(regularUserId);
        expect(response.body.details.reason).toBe('Risk profile reassessment');
      });

      it('should return 403 for regular user trying to create admin request', () => {
        // Regular users cannot access trader endpoint
        return request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            targetUserId: anotherUserId,
            accountId: testAccountId3,
            portfolioId: testPortfolio3Id,
            suggestedPortfolioId: testPortfolioId,
            reason: 'Test reason',
            answers: [
              { questionId: testQuestionId1, answer: 'medium' },
              { questionId: testQuestionId2, answer: 'medium' },
            ],
          })
          .expect(403);
      });

      it('should return 400 for missing required fields', () => {
        return request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .send({
            targetUserId: regularUserId,
            accountId: testAccountId2,
            // Missing portfolioId, suggestedPortfolioId, reason, answers
          })
          .expect(400);
      });

      it('should return 400 when answers array is empty', () => {
        return request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .send({
            targetUserId: regularUserId,
            accountId: testAccountId2,
            portfolioId: testPortfolio3Id,
            suggestedPortfolioId: testPortfolio2Id,
            reason: 'Test',
            answers: [], // Empty answers
          })
          .expect(400);
      });
    });

    describe('POST /api/v1/portfolio-requests/:id/confirm', () => {
      it('should allow target user to confirm and auto-approve', async () => {
        // Cancel any pending requests on testAccountId2 for this test
        await dataSource.query(
          `UPDATE "account_requests" SET status = 'cancelled'
           WHERE account_id = $1 AND status IN ('draft', 'pending_approval', 'pending_user_confirmation', 'approved', 'processing')`,
          [testAccountId2],
        );

        // Create a fresh admin request for confirmation test
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .send({
            targetUserId: regularUserId,
            accountId: testAccountId2,
            portfolioId: testPortfolio3Id,
            suggestedPortfolioId: testPortfolio2Id,
            reason: 'For confirmation test',
            answers: [
              { questionId: testQuestionId1, answer: 'medium' },
              { questionId: testQuestionId2, answer: 'medium' },
            ],
          });

        const requestId = createResponse.body.id;

        // User confirms
        const confirmResponse = await request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/confirm`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(confirmResponse.body.status).toBe(AccountRequestStatus.APPROVED);
        expect(confirmResponse.body.details.userConfirmedAt).toBeDefined();
      });

      it('should return 403 for wrong user trying to confirm', async () => {
        // Cancel any pending requests on testAccountId2 for this test
        await dataSource.query(
          `UPDATE "account_requests" SET status = 'cancelled'
           WHERE account_id = $1 AND status IN ('draft', 'pending_approval', 'pending_user_confirmation', 'approved', 'processing')`,
          [testAccountId2],
        );

        // Create request targeting regularUser
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .send({
            targetUserId: regularUserId,
            accountId: testAccountId2,
            portfolioId: testPortfolio3Id,
            suggestedPortfolioId: testPortfolio2Id,
            reason: 'Test',
            answers: [
              { questionId: testQuestionId1, answer: 'high' },
              { questionId: testQuestionId2, answer: 'long' },
            ],
          });

        // Wrong user tries to confirm
        return request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${createResponse.body.id}/confirm`)
          .set('Authorization', `Bearer ${anotherUserToken}`)
          .expect(403);
      });
    });
  });

  // ============================================================================
  // WORKFLOW TESTS (Admin-initiated flow: create -> confirm -> process)
  // Note: The old approve/reject workflow for user-initiated requests has been removed.
  // Admin-initiated requests are auto-approved when user confirms.
  // ============================================================================
  describe('Workflow Operations', () => {
    let requestId: string;

    // Helper to create a fresh request in PENDING_USER_CONFIRMATION state
    // Uses testPortfolio3Id which has a linked submission (testSubmissionForPortfolio3Id) with testAccountId2
    const createPendingRequest = async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/portfolio-requests')
        .set('Authorization', `Bearer ${traderToken}`)
        .send({
          targetUserId: regularUserId,
          accountId: testAccountId2, // Must match the submission's account_id
          portfolioId: testPortfolio3Id, // Uses the portfolio that was set up in beforeAll with linked submission
          suggestedPortfolioId: testPortfolio2Id,
          reason: 'Workflow test request',
          answers: [
            { questionId: testQuestionId1, answer: 'low' },
            { questionId: testQuestionId2, answer: 'short' },
          ],
        })
        .expect(201);

      return createResponse.body.id;
    };

    beforeEach(async () => {
      // Clean up any pending requests on testAccountId2 (matches the submission's account_id)
      await dataSource.query(
        `UPDATE "account_requests" SET status = 'cancelled'
         WHERE account_id = $1 AND status IN ('draft', 'pending_approval', 'pending_user_confirmation', 'approved', 'processing')`,
        [testAccountId2],
      );
      // Reset the submission's portfolio_id back to testPortfolio3Id for the next test
      // This is necessary because process handler updates the submission's portfolioId
      await dataSource.query(
        `UPDATE "question_submissions" SET portfolio_id = $1 WHERE id = $2`,
        [testPortfolio3Id, testSubmissionForPortfolio3Id],
      );
    });

    describe('POST /api/v1/portfolio-requests/:id/cancel', () => {
      it('should allow user to cancel a pending confirmation request', async () => {
        requestId = await createPendingRequest();

        const response = await request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/cancel`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ reason: 'Changed my mind' })
          .expect(200);

        expect(response.body.status).toBe(AccountRequestStatus.CANCELLED);
      });

      it('should not allow cancelling an already approved request', async () => {
        requestId = await createPendingRequest();

        // User confirms (auto-approves)
        await request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/confirm`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        // Try to cancel - should fail
        return request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/cancel`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ reason: 'Too late' })
          .expect(422);
      });
    });

    describe('POST /api/v1/portfolio-requests/:id/process', () => {
      it('should allow trader to process an approved request', async () => {
        requestId = await createPendingRequest();

        // User confirms (auto-approves)
        await request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/confirm`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        // Trader processes
        const response = await request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/process`)
          .set('Authorization', `Bearer ${traderToken}`)
          .expect(200);

        expect(response.body.status).toBe(AccountRequestStatus.COMPLETED);
      });

      it('should not allow processing a pending confirmation request', async () => {
        requestId = await createPendingRequest();

        // Try to process without confirmation
        return request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/process`)
          .set('Authorization', `Bearer ${traderToken}`)
          .expect(422);
      });

      it('should return 403 for regular user trying to process', async () => {
        requestId = await createPendingRequest();

        // User confirms (auto-approves)
        await request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/confirm`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        // Regular user tries to process
        return request(app.getHttpServer())
          .post(`/api/v1/portfolio-requests/${requestId}/process`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });
    });
  });

  // ============================================================================
  // QUERY ENDPOINTS TESTS
  // ============================================================================
  describe('Query Endpoints', () => {
    describe('GET /api/v1/portfolio-requests/:id', () => {
      it('should get a request by ID', async () => {
        // Cancel any pending requests on testAccountId3 for this test
        await dataSource.query(
          `UPDATE "account_requests" SET status = 'cancelled'
           WHERE account_id = $1 AND status IN ('draft', 'pending_approval', 'pending_user_confirmation', 'approved', 'processing')`,
          [testAccountId3],
        );
        // Clean up existing submissions and answers for testAccountId3
        await dataSource.query(
          `DELETE FROM "question_answers" WHERE submission_id IN (SELECT id FROM "question_submissions" WHERE account_id = $1)`,
          [testAccountId3],
        );
        await dataSource.query(
          `DELETE FROM "question_submissions" WHERE account_id = $1`,
          [testAccountId3],
        );

        // Create a portfolio with linked submission for the test
        const queryPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
        await dataSource.query(
          `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
          [
            queryPortfolioId,
            'Query Test Portfolio',
            testCompanyId,
            'high',
            'system',
          ],
        );

        const querySubmissionId = generateTestId(
          EntityTypes.QUESTION_SUBMISSION,
        );
        await dataSource.query(
          `INSERT INTO "question_submissions" (id, user_id, account_id, question_goal, answer_date, portfolio_id, created_by, created_at, updated_by, updated_at)
           VALUES ($1, $2, $3, $4, NOW(), $5, $6, NOW(), $6, NOW())`,
          [
            querySubmissionId,
            regularUserId,
            testAccountId3,
            'RISK_PROFILE',
            queryPortfolioId,
            'system',
          ],
        );

        // Add initial answers
        const qAnswerId1 = generateTestId(EntityTypes.QUESTION_ANSWER);
        await dataSource.query(
          `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
          [qAnswerId1, querySubmissionId, testQuestionId1, 'high', 'system'],
        );

        const qAnswerId2 = generateTestId(EntityTypes.QUESTION_ANSWER);
        await dataSource.query(
          `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
          [qAnswerId2, querySubmissionId, testQuestionId2, 'long', 'system'],
        );

        // Trader creates request
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .send({
            targetUserId: regularUserId,
            accountId: testAccountId3,
            portfolioId: queryPortfolioId,
            suggestedPortfolioId: testPortfolio2Id,
            reason: 'Query test',
            answers: [
              { questionId: testQuestionId1, answer: 'low' },
              { questionId: testQuestionId2, answer: 'short' },
            ],
          })
          .expect(201);

        const getResponse = await request(app.getHttpServer())
          .get(`/api/v1/portfolio-requests/${createResponse.body.id}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(getResponse.body.id).toBe(createResponse.body.id);
        expect(getResponse.body).toHaveProperty('details');
        expect(getResponse.body.details).toHaveProperty('riskProfile');
      });

      it('should return 404 for non-existent request', () => {
        return request(app.getHttpServer())
          .get(
            '/api/v1/portfolio-requests/00000000-0000-0000-0000-000000000000',
          )
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(404);
      });
    });

    describe('GET /api/v1/portfolio-requests/my-requests', () => {
      it('should list user own requests', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/portfolio-requests/my-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('total');
        expect(response.body).toHaveProperty('page');
        expect(response.body).toHaveProperty('limit');
        expect(Array.isArray(response.body.data)).toBe(true);
      });
    });

    describe('GET /api/v1/portfolio-requests/pending-confirmations', () => {
      it('should list pending confirmations for user', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/portfolio-requests/pending-confirmations')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);

        // All should be pending user confirmation
        response.body.data.forEach((req: any) => {
          expect(req.status).toBe(
            AccountRequestStatus.PENDING_USER_CONFIRMATION,
          );
        });
      });
    });

    describe('GET /api/v1/portfolio-requests/pending-approvals', () => {
      it('should list pending approvals for trader', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/portfolio-requests/pending-approvals')
          .set('Authorization', `Bearer ${traderToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);

        // All should be approved (waiting for processing in new flow)
        // or pending_approval if there are any user-initiated ones
        response.body.data.forEach((req: any) => {
          expect([
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ]).toContain(req.status);
        });
      });

      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/portfolio-requests/pending-approvals')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });
    });

    describe('GET /api/v1/portfolio-requests', () => {
      it('should list all requests for trader', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${traderToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('total');
      });

      it('should filter by status', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/portfolio-requests')
          .query({ status: AccountRequestStatus.CANCELLED })
          .set('Authorization', `Bearer ${traderToken}`)
          .expect(200);

        response.body.data.forEach((req: any) => {
          expect(req.status).toBe(AccountRequestStatus.CANCELLED);
        });
      });

      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/portfolio-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });
    });
  });

  // ============================================================================
  // COMPLETE WORKFLOW E2E TEST
  // Note: Only admin-initiated workflow is tested as user-initiated flow was removed.
  // ============================================================================
  describe('Complete Workflow E2E', () => {
    beforeEach(async () => {
      // Clean up any pending requests on testAccountId5 before each workflow test
      await dataSource.query(
        `UPDATE "account_requests" SET status = 'cancelled'
         WHERE account_id = $1 AND status IN ('draft', 'pending_approval', 'pending_user_confirmation', 'approved', 'processing')`,
        [testAccountId5],
      );
      // Clean up existing submissions and answers
      await dataSource.query(
        `DELETE FROM "question_answers" WHERE submission_id IN (SELECT id FROM "question_submissions" WHERE account_id = $1)`,
        [testAccountId5],
      );
      await dataSource.query(
        `DELETE FROM "question_submissions" WHERE account_id = $1`,
        [testAccountId5],
      );
    });

    it('should complete admin-initiated workflow: trader create -> user confirm -> auto-approve -> process', async () => {
      // Step 1: Create a portfolio with linked submission for admin workflow test
      const adminWorkflowPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          adminWorkflowPortfolioId,
          'Admin Workflow Test Portfolio',
          testCompanyId,
          'high',
          'system',
        ],
      );

      // Create a unique suggested portfolio for this test (to avoid OneToOne constraint issues)
      const adminWorkflowSuggestedPortfolioId = generateTestId(
        EntityTypes.PORTFOLIO,
      );
      await dataSource.query(
        `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          adminWorkflowSuggestedPortfolioId,
          'Admin Workflow Suggested Portfolio',
          testCompanyId,
          'low',
          'system',
        ],
      );

      const adminWorkflowSubmissionId = generateTestId(
        EntityTypes.QUESTION_SUBMISSION,
      );
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, account_id, question_goal, answer_date, portfolio_id, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), $5, $6, NOW(), $6, NOW())`,
        [
          adminWorkflowSubmissionId,
          regularUserId,
          testAccountId5,
          'RISK_PROFILE',
          adminWorkflowPortfolioId, // Link to portfolio
          'system',
        ],
      );

      // Create initial answers for the submission
      const workflowAnswerId1 = generateTestId(EntityTypes.QUESTION_ANSWER);
      await dataSource.query(
        `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          workflowAnswerId1,
          adminWorkflowSubmissionId,
          testQuestionId1,
          'high',
          'system',
        ],
      );

      const workflowAnswerId2 = generateTestId(EntityTypes.QUESTION_ANSWER);
      await dataSource.query(
        `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          workflowAnswerId2,
          adminWorkflowSubmissionId,
          testQuestionId2,
          'long',
          'system',
        ],
      );

      // Step 2: Trader creates request for user with new answers
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/portfolio-requests')
        .set('Authorization', `Bearer ${traderToken}`)
        .send({
          targetUserId: regularUserId,
          accountId: testAccountId5,
          portfolioId: adminWorkflowPortfolioId, // Current portfolio (with linked submission)
          suggestedPortfolioId: adminWorkflowSuggestedPortfolioId, // Unique portfolio for this test
          reason: 'Complete workflow test',
          answers: [
            { questionId: testQuestionId1, answer: 'low' }, // Changed from high to low
            { questionId: testQuestionId2, answer: 'short' }, // Changed from long to short
          ],
        })
        .expect(201);

      const requestId = createResponse.body.id;
      expect(createResponse.body.status).toBe(
        AccountRequestStatus.PENDING_USER_CONFIRMATION,
      );

      // Step 3: User confirms (auto-approves)
      const confirmResponse = await request(app.getHttpServer())
        .post(`/api/v1/portfolio-requests/${requestId}/confirm`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(confirmResponse.body.status).toBe(AccountRequestStatus.APPROVED);
      expect(confirmResponse.body.details.userConfirmedAt).toBeDefined();

      // Step 4: Trader processes
      const processResponse = await request(app.getHttpServer())
        .post(`/api/v1/portfolio-requests/${requestId}/process`)
        .set('Authorization', `Bearer ${traderToken}`)
        .expect(200);

      expect(processResponse.body.status).toBe(AccountRequestStatus.COMPLETED);

      // Step 5: Verify final state
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/portfolio-requests/${requestId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(getResponse.body.status).toBe(AccountRequestStatus.COMPLETED);
    });

    it('should complete cancellation workflow: trader create -> user cancel', async () => {
      // Step 1: Create a portfolio with linked submission
      const cancelWorkflowPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, name, company_id, risk_level, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          cancelWorkflowPortfolioId,
          'Cancel Workflow Test Portfolio',
          testCompanyId,
          'high',
          'system',
        ],
      );

      const cancelWorkflowSubmissionId = generateTestId(
        EntityTypes.QUESTION_SUBMISSION,
      );
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, account_id, question_goal, answer_date, portfolio_id, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), $5, $6, NOW(), $6, NOW())`,
        [
          cancelWorkflowSubmissionId,
          regularUserId,
          testAccountId5,
          'RISK_PROFILE',
          cancelWorkflowPortfolioId,
          'system',
        ],
      );

      // Create initial answers for the submission
      const cancelAnswerId1 = generateTestId(EntityTypes.QUESTION_ANSWER);
      await dataSource.query(
        `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          cancelAnswerId1,
          cancelWorkflowSubmissionId,
          testQuestionId1,
          'high',
          'system',
        ],
      );

      const cancelAnswerId2 = generateTestId(EntityTypes.QUESTION_ANSWER);
      await dataSource.query(
        `INSERT INTO "question_answers" (id, submission_id, question_id, answer, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          cancelAnswerId2,
          cancelWorkflowSubmissionId,
          testQuestionId2,
          'long',
          'system',
        ],
      );

      // Step 2: Trader creates request
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/portfolio-requests')
        .set('Authorization', `Bearer ${traderToken}`)
        .send({
          targetUserId: regularUserId,
          accountId: testAccountId5,
          portfolioId: cancelWorkflowPortfolioId,
          suggestedPortfolioId: testPortfolio2Id,
          reason: 'Cancel workflow test',
          answers: [
            { questionId: testQuestionId1, answer: 'low' },
            { questionId: testQuestionId2, answer: 'short' },
          ],
        })
        .expect(201);

      const requestId = createResponse.body.id;

      // Step 3: User cancels
      const cancelResponse = await request(app.getHttpServer())
        .post(`/api/v1/portfolio-requests/${requestId}/cancel`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ reason: 'User decided not to proceed' })
        .expect(200);

      expect(cancelResponse.body.status).toBe(AccountRequestStatus.CANCELLED);
    });
  });
});

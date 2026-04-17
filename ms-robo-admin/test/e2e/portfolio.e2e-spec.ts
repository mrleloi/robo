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

import { PortfolioModule } from '@presentation/modules/portfolio.module';
import { IdentityModule } from '@presentation/modules/identity.module';
import { PersistenceModule } from '@persistence/persistence.module';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';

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
import {
  RiskLevel,
  EntityStatus,
  QuestionGoal,
} from '@persistence/entities/enums';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

describe('Portfolio E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultCompanyId: string;
  let userToken: string;
  let _adminToken: string;
  let testUserId: string;
  let adminUserId: string;
  let testClientId: string;
  let testPortfolioId: string;
  let testSubmissionId: string;
  let otherUserId: string;
  let _otherUserToken: string;
  let otherPortfolioId: string;
  let otherSubmissionId: string;

  const TEST_USER = {
    username: 'portfoliouser',
    password: E2E_PASSWORDS.PORTFOLIO,
    firstName: 'Portfolio',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  const ADMIN_USER = {
    username: 'portfolioadmin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'Portfolio',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  };

  const OTHER_USER = {
    username: 'otherportfoliouser',
    password: E2E_PASSWORDS.OTHER,
    firstName: 'Other',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  beforeAll(async () => {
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
        PortfolioModule,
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

    // Seed roles
    await seedTestRoles(dataSource);

    // Create company
    defaultCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())`,
      [defaultCompanyId, 'Portfolio Test Company'],
    );

    // Create admin user
    adminUserId = generateTestId(EntityTypes.USER);
    const adminHashedPassword = await bcrypt.hash(ADMIN_USER.password, 10);
    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        adminUserId,
        ADMIN_USER.username,
        adminHashedPassword,
        ADMIN_USER.firstName,
        ADMIN_USER.lastName,
        ADMIN_USER.roleId,
        defaultCompanyId,
      ],
    );

    // Create test user
    testUserId = generateTestId(EntityTypes.USER);
    const userHashedPassword = await bcrypt.hash(TEST_USER.password, 10);
    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        testUserId,
        TEST_USER.username,
        userHashedPassword,
        TEST_USER.firstName,
        TEST_USER.lastName,
        TEST_USER.roleId,
        defaultCompanyId,
      ],
    );

    // Create client for test user
    testClientId = generateTestId(EntityTypes.CLIENT);
    await dataSource.query(
      `INSERT INTO "clients" (id, user_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [testClientId, testUserId, EntityStatus.ACTIVE],
    );

    // Create other user for access control tests
    otherUserId = generateTestId(EntityTypes.USER);
    const otherHashedPassword = await bcrypt.hash(OTHER_USER.password, 10);
    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        otherUserId,
        OTHER_USER.username,
        otherHashedPassword,
        OTHER_USER.firstName,
        OTHER_USER.lastName,
        OTHER_USER.roleId,
        defaultCompanyId,
      ],
    );

    // Create client for other user
    const otherClientId = generateTestId(EntityTypes.CLIENT);
    await dataSource.query(
      `INSERT INTO "clients" (id, user_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [otherClientId, otherUserId, EntityStatus.ACTIVE],
    );

    // Create portfolio for test user
    testPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [
        testPortfolioId,
        'My Test Portfolio',
        'A test portfolio for e2e tests',
        defaultCompanyId,
        RiskLevel.MEDIUM,
      ],
    );

    // Create question submission to link portfolio to user
    testSubmissionId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, portfolio_id, question_goal, answer_date, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, NOW(), NOW(), NOW())`,
      [
        testSubmissionId,
        testUserId,
        testPortfolioId,
        QuestionGoal.RISK_PROFILE,
      ],
    );

    // Create portfolio for other user (for access control tests)
    otherPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [
        otherPortfolioId,
        'Other User Portfolio',
        'Another users portfolio',
        defaultCompanyId,
        RiskLevel.HIGH,
      ],
    );

    // Create question submission for other user's portfolio
    otherSubmissionId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, portfolio_id, question_goal, answer_date, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, NOW(), NOW(), NOW())`,
      [
        otherSubmissionId,
        otherUserId,
        otherPortfolioId,
        QuestionGoal.RISK_PROFILE,
      ],
    );

    // Sync profile numbers
    await syncProfileNumbers(dataSource);

    // Get tokens
    const userLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: TEST_USER.username,
        password: TEST_USER.password,
      });
    userToken = userLoginResponse.body.token;

    const adminLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: ADMIN_USER.username,
        password: ADMIN_USER.password,
      });
    _adminToken = adminLoginResponse.body.token;

    const otherUserLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: OTHER_USER.username,
        password: OTHER_USER.password,
      });
    _otherUserToken = otherUserLoginResponse.body.token;
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  describe('GET /api/v1/portfolios/my-portfolios', () => {
    it('should list portfolios for authenticated user', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('total');
          expect(res.body).toHaveProperty('page');
          expect(res.body).toHaveProperty('limit');
          expect(res.body).toHaveProperty('totalPages');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.total).toBeGreaterThanOrEqual(1);

          // Verify our test portfolio is in the list
          const testPortfolio = res.body.data.find(
            (p: any) => p.id === testPortfolioId,
          );
          expect(testPortfolio).toBeDefined();
          expect(testPortfolio.name).toBe('My Test Portfolio');
        });
    });

    it('should support pagination', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .query({ page: 1, limit: 5 })
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.page).toBe(1);
          expect(res.body.limit).toBe(5);
        });
    });

    it('should support sorting', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .query({ sortBy: 'name', sortOrder: 'ASC' })
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should not return other users portfolios', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          // Other user's portfolio should not be in the list
          const otherPortfolio = res.body.data.find(
            (p: any) => p.id === otherPortfolioId,
          );
          expect(otherPortfolio).toBeUndefined();
        });
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .expect(401);
    });
  });

  describe('GET /api/v1/portfolios/:id', () => {
    it('should get portfolio by ID for owner', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.id).toBe(testPortfolioId);
          expect(res.body).toHaveProperty('name');
          expect(res.body.name).toBe('My Test Portfolio');
          expect(res.body).toHaveProperty('description');
          expect(res.body).toHaveProperty('riskLevel');
          expect(res.body.riskLevel).toBe(RiskLevel.MEDIUM);
        });
    });

    it('should return 403 when accessing other users portfolio', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/portfolios/${otherPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 404 for non-existent portfolio', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/PTF-99999999')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/portfolios/${testPortfolioId}`)
        .expect(401);
    });
  });

  describe('PATCH /api/v1/portfolios/:id', () => {
    it('should update portfolio name for owner', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated Portfolio Name' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.id).toBe(testPortfolioId);
          expect(res.body.name).toBe('Updated Portfolio Name');
        });
    });

    it('should update portfolio description for owner', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ description: 'Updated description' })
        .expect(200)
        .expect((res) => {
          expect(res.body.description).toBe('Updated description');
        });
    });

    it('should update multiple fields at once', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Final Portfolio Name',
          description: 'Final description',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Final Portfolio Name');
          expect(res.body.description).toBe('Final description');
        });
    });

    it('should return 403 when updating other users portfolio', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${otherPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Portfolio' })
        .expect(403);
    });

    it('should return 404 for non-existent portfolio', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/portfolios/PTF-99999999')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Test' })
        .expect(404);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .send({ name: 'Test' })
        .expect(401);
    });
  });

  describe('DELETE /api/v1/portfolios/:id', () => {
    let portfolioToDelete: string;
    let submissionForDelete: string;

    beforeEach(async () => {
      // Create a fresh portfolio to delete
      portfolioToDelete = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [
          portfolioToDelete,
          'Portfolio To Delete',
          'Will be deleted',
          defaultCompanyId,
          RiskLevel.LOW,
        ],
      );

      // Create submission to link it to user
      submissionForDelete = generateTestId(EntityTypes.QUESTION_SUBMISSION);
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, portfolio_id, question_goal, answer_date, "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, NOW(), NOW(), NOW())`,
        [
          submissionForDelete,
          testUserId,
          portfolioToDelete,
          QuestionGoal.RISK_PROFILE,
        ],
      );

      await syncProfileNumbers(dataSource);
    });

    it('should delete portfolio for owner', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${portfolioToDelete}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(204);
    });

    it('should return 403 when deleting other users portfolio', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${otherPortfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 404 for non-existent portfolio', () => {
      return request(app.getHttpServer())
        .delete('/api/v1/portfolios/PTF-99999999')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${portfolioToDelete}`)
        .expect(401);
    });

    it('should soft delete (portfolio not visible after deletion)', async () => {
      // Create another portfolio to delete
      const portfolioId = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [
          portfolioId,
          'Another Portfolio',
          'Another one',
          defaultCompanyId,
          RiskLevel.HIGH,
        ],
      );

      const subId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, portfolio_id, question_goal, answer_date, "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, NOW(), NOW(), NOW())`,
        [subId, testUserId, portfolioId, QuestionGoal.RISK_PROFILE],
      );

      await syncProfileNumbers(dataSource);

      // Delete it
      await request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${portfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(204);

      // Verify it's not accessible anymore
      await request(app.getHttpServer())
        .get(`/api/v1/portfolios/${portfolioId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });
  });
});

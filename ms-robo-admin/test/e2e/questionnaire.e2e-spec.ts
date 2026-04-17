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
import {
  cipQuestionSeedData,
  cipConfirmationQuestionSeedData,
} from '@persistence/seeds/question/question-seed.data';

import { authConfig, appConfig } from '@infrastructure/config';
import { databaseConfig } from '@persistence/config';

import { QuestionnaireModule } from '@presentation/modules/questionnaire.module';
import {
  generateTestId,
  syncProfileNumbers,
  seedTestRoles,
  TestRoleIds,
  EntityTypes,
  resetTestIdCounters,
} from './helpers/test-id-generator';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

/**
 * Questionnaire Admin E2E Tests
 *
 * Tests admin-only endpoints:
 * - GET /api/v1/questionnaires/:goal/submissions (list all submissions)
 * - POST /api/v1/questions (create question)
 * - PATCH /api/v1/questions/:id (update question)
 * - DELETE /api/v1/questions/:id (delete question)
 *
 * Client endpoints (GET questions, POST submissions) are tested in robo-api.
 */
describe('Questionnaire Admin E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const ADMIN_USER = {
    username: 'admin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'System',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  };

  const STAFF_USER = {
    username: 'staffuser',
    password: E2E_PASSWORDS.STAFF,
    firstName: 'Staff',
    lastName: 'User',
    roleId: TestRoleIds.STAFF,
  };

  const REGULAR_USER = {
    username: 'regularuser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Regular',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  let adminToken: string;
  let staffToken: string;
  let regularUserToken: string;
  let companyId: string;
  let questionIds: Record<string, string> = {};

  beforeAll(async () => {
    // Reset ID counters since this test drops and recreates the schema
    resetTestIdCounters();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [authConfig, appConfig, databaseConfig],
          ignoreEnvFile: false,
          envFilePath: '.env.test',
        }),
        EventEmitterModule.forRoot(),
        TypeOrmModule.forRootAsync({
          useClass: TypeOrmConfigService,
          dataSourceFactory: async (options: DataSourceOptions) => {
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
    dataSource = moduleFixture.get<DataSource>(DataSource);

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
    });
    app.useGlobalInterceptors(
      new ClassSerializerInterceptor(app.get(Reflector)),
    );

    await app.init();

    // Seed roles and permissions
    await seedTestRoles(dataSource);

    // Create default company
    companyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())
       `,
      [companyId, 'Questionnaire Test Company'],
    );

    // Create test users
    const adminPassword = await bcrypt.hash(ADMIN_USER.password, 10);
    const staffPassword = await bcrypt.hash(STAFF_USER.password, 10);
    const regularPassword = await bcrypt.hash(REGULAR_USER.password, 10);

    const adminUserId = generateTestId(EntityTypes.USER);
    const staffUserId = generateTestId(EntityTypes.USER);
    const regularUserId = generateTestId(EntityTypes.USER);

    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       `,
      [
        adminUserId,
        ADMIN_USER.username,
        adminPassword,
        ADMIN_USER.firstName,
        ADMIN_USER.lastName,
        ADMIN_USER.roleId,
        companyId,
      ],
    );

    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       `,
      [
        staffUserId,
        STAFF_USER.username,
        staffPassword,
        STAFF_USER.firstName,
        STAFF_USER.lastName,
        STAFF_USER.roleId,
        companyId,
      ],
    );

    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       `,
      [
        regularUserId,
        REGULAR_USER.username,
        regularPassword,
        REGULAR_USER.firstName,
        REGULAR_USER.lastName,
        REGULAR_USER.roleId,
        companyId,
      ],
    );

    // Create client for regular user
    const clientId = generateTestId(EntityTypes.CLIENT);
    await dataSource.query(
      `INSERT INTO "clients" (id, user_id, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())
       `,
      [clientId, regularUserId],
    );

    // Seed questions
    const allQuestionData = [
      ...cipQuestionSeedData,
      ...cipConfirmationQuestionSeedData,
    ];
    for (const q of allQuestionData) {
      const questionId = generateTestId(EntityTypes.QUESTION);
      questionIds[q.name] = questionId;

      await dataSource.query(
        `INSERT INTO "questions" (
          id, company_id, name, display_name, description,
          question_detail, answer_type, page, sequence, question_num,
          answer_options, created_by, created_at, updated_by, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), $12, NOW())
        `,
        [
          questionId,
          companyId,
          q.name,
          q.displayName,
          q.description,
          q.questionDetail,
          q.answerType,
          q.page,
          q.sequence,
          q.questionNum,
          q.answerOptions ? JSON.stringify(q.answerOptions) : null,
          'system',
        ],
      );
    }

    // Sync profile numbers
    await syncProfileNumbers(dataSource);

    // Login to get tokens
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: ADMIN_USER.username, password: ADMIN_USER.password });
    adminToken = adminLogin.body.token;

    const staffLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: STAFF_USER.username, password: STAFF_USER.password });
    staffToken = staffLogin.body.token;

    const regularLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: REGULAR_USER.username,
        password: REGULAR_USER.password,
      });
    regularUserToken = regularLogin.body.token;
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
  // ADMIN SUBMISSIONS LIST
  // ============================================================================
  describe('GET /api/v1/questionnaires/:questionGoal/submissions (Admin List All)', () => {
    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/questionnaires/RISK_PROFILE/submissions')
        .expect(401);
    });

    it('should allow admin to list all submissions', () => {
      return request(app.getHttpServer())
        .get('/api/v1/questionnaires/RISK_PROFILE/submissions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('should allow staff to list all submissions', () => {
      return request(app.getHttpServer())
        .get('/api/v1/questionnaires/RISK_PROFILE/submissions')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('should deny regular user access', () => {
      return request(app.getHttpServer())
        .get('/api/v1/questionnaires/RISK_PROFILE/submissions')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });
  });

  // ============================================================================
  // ADMIN QUESTION MANAGEMENT
  // ============================================================================
  describe('POST /api/v1/questions (Create Question)', () => {
    it('should allow admin to create a new question', () => {
      return request(app.getHttpServer())
        .post('/api/v1/questions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          companyId: companyId,
          name: 'Test Question',
          displayName: 'Test Question',
          questionDetail: 'This is a test question?',
          answerType: 'SINGLE',
          page: 'PROFILE',
          sequence: 100,
          answerOptions: [
            { label: 'A', value: 'option_a', score: 1 },
            { label: 'B', value: 'option_b', score: 2 },
          ],
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.name).toBe('Test Question');
        });
    });

    it('should return 403 for non-admin users', () => {
      return request(app.getHttpServer())
        .post('/api/v1/questions')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          companyId: companyId,
          name: 'Test Question 2',
          questionDetail: 'This is another test question?',
          answerType: 'SINGLE',
        })
        .expect(403);
    });

    it('should return 403 for staff users', () => {
      return request(app.getHttpServer())
        .post('/api/v1/questions')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          companyId: companyId,
          name: 'Test Question 3',
          questionDetail: 'Yet another test question?',
          answerType: 'SINGLE',
        })
        .expect(403);
    });
  });

  describe('PATCH /api/v1/questions/:id (Update Question)', () => {
    it('should allow admin to update a question', () => {
      const questionId = questionIds['Investment Objectives'];
      return request(app.getHttpServer())
        .patch(`/api/v1/questions/${questionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          displayName: 'Updated Investment Objectives',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.displayName).toBe('Updated Investment Objectives');
        });
    });

    it('should return 403 for non-admin users', () => {
      const questionId = questionIds['Investment Objectives'];
      return request(app.getHttpServer())
        .patch(`/api/v1/questions/${questionId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ displayName: 'Hacked Name' })
        .expect(403);
    });

    it('should return 404 for non-existent question', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/questions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ displayName: 'Test' })
        .expect(404);
    });
  });

  describe('DELETE /api/v1/questions/:id (Delete Question)', () => {
    const testQuestionId = 'QST-99999999';

    beforeAll(async () => {
      // Create a question to delete with fixed ID
      await dataSource.query(
        `INSERT INTO "questions" (
          id, company_id, name, display_name,
          question_detail, answer_type, page, sequence,
          created_by, created_at, updated_by, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())
        `,
        [
          testQuestionId,
          companyId,
          'Delete Test',
          'Delete Test',
          'Question to be deleted',
          'SINGLE',
          'PROFILE',
          999,
          'system',
        ],
      );
    });

    it('should allow admin to delete a question', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/questions/${testQuestionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);
    });

    it('should return 403 for non-admin users', () => {
      const questionId = questionIds['Risk Capital Percentage'];
      return request(app.getHttpServer())
        .delete(`/api/v1/questions/${questionId}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);
    });
  });
});

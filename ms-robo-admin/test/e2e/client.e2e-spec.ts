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

import { ClientModule } from '@presentation/modules/client.module';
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

describe('Client E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultCompanyId: string;
  let defaultBranchId: string;
  let userToken: string;
  let adminToken: string;
  let testUserId: string;
  let adminUserId: string;
  let testClientId: string;
  let testAccountId: string;
  let testAccountGroupId: string;
  let testAgentId: string;
  let testPortfolioId: string;
  let secondAccountId: string;

  const TEST_USER = {
    username: 'clientuser',
    password: E2E_PASSWORDS.CLIENT,
    firstName: 'Client',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  const ADMIN_USER = {
    username: 'clientadmin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'Client',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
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
        ClientModule,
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
      [defaultCompanyId, 'Client Test Company'],
    );

    // Create branch (required for agent)
    defaultBranchId = generateTestId(EntityTypes.BRANCH);
    await dataSource.query(
      `INSERT INTO "branches" (id, company_id, name, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [defaultBranchId, defaultCompanyId, 'Test Branch'],
    );

    // Create agent (for accounts)
    testAgentId = generateTestId(EntityTypes.AGENT);
    await dataSource.query(
      `INSERT INTO "agents" (id, branch_id, name, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [testAgentId, defaultBranchId, 'Test Agent'],
    );

    // Create account group
    testAccountGroupId = generateTestId(EntityTypes.ACCOUNT_GROUP);
    await dataSource.query(
      `INSERT INTO "account_groups" (id, name, category, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [testAccountGroupId, 'Test Account Group', 'Cash'],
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
      `INSERT INTO "clients" (id, user_id, name, short_name, nric, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [
        testClientId,
        testUserId,
        'John Doe',
        'JD',
        'S1234567A',
        EntityStatus.ACTIVE,
      ],
    );

    // Create portfolio for account
    testPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [
        testPortfolioId,
        'Client Portfolio',
        'Portfolio for client account',
        defaultCompanyId,
        RiskLevel.MEDIUM,
      ],
    );

    // Create question submission to link portfolio to user
    const submissionId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, portfolio_id, question_goal, answer_date, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, NOW(), NOW(), NOW())`,
      [submissionId, testUserId, testPortfolioId, QuestionGoal.RISK_PROFILE],
    );

    // Create first account
    testAccountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, short_name, account_group_id, agent_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [
        testAccountId,
        'Test Investment Account',
        'TIA',
        testAccountGroupId,
        testAgentId,
        EntityStatus.ACTIVE,
      ],
    );

    // Link first account to client
    const clientAccountId = generateTestId(EntityTypes.CLIENT_ACCOUNT);
    await dataSource.query(
      `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [clientAccountId, testClientId, testAccountId, 'Single', 1],
    );

    // Create second account
    secondAccountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, short_name, account_group_id, agent_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [
        secondAccountId,
        'Second Investment Account',
        'SIA',
        testAccountGroupId,
        testAgentId,
        EntityStatus.ACTIVE,
      ],
    );

    // Link second account to client
    const clientAccountId2 = generateTestId(EntityTypes.CLIENT_ACCOUNT);
    await dataSource.query(
      `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [clientAccountId2, testClientId, secondAccountId, 'Single', 2],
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
    adminToken = adminLoginResponse.body.token;
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  describe('GET /api/v1/clients/me/accounts', () => {
    it('should return accounts for authenticated user with client', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);

      // Check first account
      const firstAccount = res.body.data.find(
        (a: any) => a.id === testAccountId,
      );
      expect(firstAccount).toBeDefined();
      expect(firstAccount).toHaveProperty('id');
      expect(firstAccount).toHaveProperty('name');
      expect(firstAccount).toHaveProperty('status');

      // Check second account
      const secondAccount = res.body.data.find(
        (a: any) => a.id === secondAccountId,
      );
      expect(secondAccount).toBeDefined();
    });

    it('should return account with status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const account = res.body.data.find((a: any) => a.id === testAccountId);
      expect(account.status).toBe(EntityStatus.ACTIVE);
    });

    it('should return empty array for user without client', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
      // Admin user doesn't have a client, so should return empty
      expect(res.body.data.length).toBe(0);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('Multiple clients isolation', () => {
    let otherUserId: string;
    let otherUserToken: string;
    let otherClientId: string;
    let otherAccountId: string;

    beforeAll(async () => {
      // Create another user with a different account
      otherUserId = generateTestId(EntityTypes.USER);
      const otherHashedPassword = await bcrypt.hash(E2E_PASSWORDS.OTHER, 10);
      await dataSource.query(
        `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          otherUserId,
          'otherclientuser',
          otherHashedPassword,
          'Other',
          'Client',
          TestRoleIds.USER,
          defaultCompanyId,
        ],
      );

      otherClientId = generateTestId(EntityTypes.CLIENT);
      await dataSource.query(
        `INSERT INTO "clients" (id, user_id, status, "created_at", "updated_at")
         VALUES ($1, $2, $3, NOW(), NOW())`,
        [otherClientId, otherUserId, EntityStatus.ACTIVE],
      );

      otherAccountId = generateTestId(EntityTypes.ACCOUNT);
      await dataSource.query(
        `INSERT INTO "accounts" (id, name, short_name, account_group_id, agent_id, status, "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
        [
          otherAccountId,
          'Other Client Account',
          'OCA',
          testAccountGroupId,
          testAgentId,
          EntityStatus.ACTIVE,
        ],
      );

      const otherClientAccountId = generateTestId(EntityTypes.CLIENT_ACCOUNT);
      await dataSource.query(
        `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [otherClientAccountId, otherClientId, otherAccountId, 'Single', 1],
      );

      await syncProfileNumbers(dataSource);

      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: 'otherclientuser',
          password: E2E_PASSWORDS.OTHER,
        });
      otherUserToken = loginResponse.body.token;
    });

    it('should not return other clients accounts', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      // Test user should not see other client's account
      const otherAccount = res.body.data.find(
        (a: any) => a.id === otherAccountId,
      );
      expect(otherAccount).toBeUndefined();
    });

    it('other user should only see their own accounts', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(200);

      // Other user should see their account
      const theirAccount = res.body.data.find(
        (a: any) => a.id === otherAccountId,
      );
      expect(theirAccount).toBeDefined();

      // Other user should NOT see test user's accounts
      const testAccount = res.body.data.find(
        (a: any) => a.id === testAccountId,
      );
      expect(testAccount).toBeUndefined();
    });
  });

  describe('GET /api/v1/clients', () => {
    it('should return paginated client list for admin', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('page');
      expect(res.body).toHaveProperty('limit');
      expect(res.body).toHaveProperty('totalPages');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.page).toBe(1);
    });

    it('should filter clients by search term', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?search=John')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      const client = res.body.data.find((c: any) => c.id === testClientId);
      expect(client).toBeDefined();
      expect(client.name).toBe('John Doe');
    });

    it('should filter clients by NRIC search', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?search=S1234567A')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      const client = res.body.data.find((c: any) => c.id === testClientId);
      expect(client).toBeDefined();
    });

    it('should filter clients by status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?status=active')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      res.body.data.forEach((c: any) => {
        expect(c.status).toBe('active');
      });
    });

    it('should return empty results for non-matching search', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?search=NonExistentName12345')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data).toHaveLength(0);
      expect(res.body.total).toBe(0);
    });

    it('should respect pagination parameters', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeLessThanOrEqual(1);
      expect(res.body.limit).toBe(1);
      expect(res.body.page).toBe(1);
    });

    it('should deny access for user without clients:read permission', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer()).get('/api/v1/clients').expect(401);
    });
  });

  describe('GET /api/v1/clients/:id', () => {
    it('should return a single client by ID for admin', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/clients/${testClientId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.id).toBe(testClientId);
      expect(res.body.name).toBe('John Doe');
      expect(res.body.shortName).toBe('JD');
      expect(res.body.nric).toBe('S1234567A');
      expect(res.body.status).toBe('active');
    });

    it('should return 404 for non-existent client', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/CLT-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should deny access for user without clients:read permission', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/clients/${testClientId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });
});

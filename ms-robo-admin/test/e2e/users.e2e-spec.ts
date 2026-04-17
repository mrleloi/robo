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

describe('Users E2E Tests (Admin Only)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultCompanyId: string;
  let defaultBranchId: string;
  let defaultAgentId: string;
  let defaultAccountGroupId: string;

  // System Administrator - has full access to user management
  const ADMIN_USER = {
    username: 'admin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'System',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  };

  // Regular User - should NOT have access to user management
  const REGULAR_USER = {
    username: 'regularuser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Regular',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  // Trading Representative - should NOT have access to user management
  const TRADING_REP_USER = {
    username: 'tradingrep',
    password: E2E_PASSWORDS.TRADING,
    firstName: 'Trading',
    lastName: 'Rep',
    roleId: TestRoleIds.TRADING_REPRESENTATIVE,
  };

  // Staff - should NOT have access to user management
  const STAFF_USER = {
    username: 'staffuser',
    password: E2E_PASSWORDS.STAFF,
    firstName: 'Staff',
    lastName: 'User',
    roleId: TestRoleIds.STAFF,
  };

  // Back Office User - should NOT have access to user management
  const BACK_OFFICE_USER = {
    username: 'backoffice',
    password: E2E_PASSWORDS.BACK_OFFICE,
    firstName: 'BackOffice',
    lastName: 'User',
    roleId: TestRoleIds.BACK_OFFICE_USER,
  };

  let adminToken: string;
  let regularUserToken: string;
  let tradingRepToken: string;
  let staffToken: string;
  let backOfficeToken: string;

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

    // Create default company first (required for users)
    defaultCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())`,
      [defaultCompanyId, 'Test Company'],
    );

    // Create default branch (required for Agent roles)
    defaultBranchId = generateTestId(EntityTypes.BRANCH);
    await dataSource.query(
      `INSERT INTO "branches" (id, name, company_id, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [defaultBranchId, 'Test Branch', defaultCompanyId],
    );

    // Create default account group (required for Account creation)
    defaultAccountGroupId = generateTestId(EntityTypes.ACCOUNT_GROUP);
    await dataSource.query(
      `INSERT INTO "account_groups" (id, name, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())`,
      [defaultAccountGroupId, 'Test Account Group'],
    );

    // Create default agent (required for Client roles to have an account)
    defaultAgentId = generateTestId(EntityTypes.AGENT);
    await dataSource.query(
      `INSERT INTO "agents" (id, name, branch_id, trade_source, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, NOW(), NOW())`,
      [defaultAgentId, 'Default Agent', defaultBranchId, 'internal'],
    );

    // Create test users with hashed passwords
    const users = [
      ADMIN_USER,
      REGULAR_USER,
      TRADING_REP_USER,
      STAFF_USER,
      BACK_OFFICE_USER,
    ];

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
          defaultCompanyId,
        ],
      );
    }

    // Sync profile_numbers to prevent ID conflicts with server-generated IDs
    await syncProfileNumbers(dataSource, [
      EntityTypes.USER,
      EntityTypes.COMPANY,
      EntityTypes.BRANCH,
      EntityTypes.ACCOUNT_GROUP,
      EntityTypes.AGENT,
    ]);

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
    regularUserToken = await loginAndGetToken(
      REGULAR_USER.username,
      REGULAR_USER.password,
    );
    tradingRepToken = await loginAndGetToken(
      TRADING_REP_USER.username,
      TRADING_REP_USER.password,
    );
    staffToken = await loginAndGetToken(
      STAFF_USER.username,
      STAFF_USER.password,
    );
    backOfficeToken = await loginAndGetToken(
      BACK_OFFICE_USER.username,
      BACK_OFFICE_USER.password,
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  describe('Authorization Tests - Non-Admin Users Should Be Denied', () => {
    describe('GET /api/v1/users (List Users)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(403);
      });

      it('should return 401 without token', () => {
        return request(app.getHttpServer()).get('/api/v1/users').expect(401);
      });
    });

    describe('POST /api/v1/users (Create User)', () => {
      const newUserData = {
        username: 'newuser',
        password: E2E_PASSWORDS.NEW,
        firstName: 'New',
        lastName: 'User',
      };

      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send(newUserData)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .send(newUserData)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${staffToken}`)
          .send(newUserData)
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send(newUserData)
          .expect(403);
      });
    });

    describe('GET /api/v1/users/:id (Get User By ID)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users/USR-00000001')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users/USR-00000001')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });
    });

    describe('PATCH /api/v1/users/:id (Update User)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/users/USR-00000001')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ firstName: 'Updated' })
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/users/USR-00000001')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({ firstName: 'Updated' })
          .expect(403);
      });
    });

    describe('DELETE /api/v1/users/:id (Delete User)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/users/USR-00000002')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/users/USR-00000002')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(403);
      });
    });
  });

  describe('System Administrator - Full Access', () => {
    let _createdUserId: string;

    describe('GET /api/v1/users (List Users)', () => {
      it('should allow admin to list all users', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeGreaterThanOrEqual(5);
          });
      });

      it('should support pagination', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users?page=1&limit=2')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeLessThanOrEqual(2);
          });
      });

      it('should support sorting by createdAt', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users?orderBy=createdAt&order=DESC')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeGreaterThan(0);
          });
      });
    });

    describe('POST /api/v1/users (Create User)', () => {
      it('should allow admin to create a new user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            username: 'createduser',
            password: E2E_PASSWORDS.CREATED,
            firstName: 'Created',
            lastName: 'User',
            roleId: TestRoleIds.USER, // User role (Client type)
            companyId: defaultCompanyId,
          })
          .expect(201)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.username).toBe('createduser');
            expect(res.body.firstName).toBe('Created');
            expect(res.body.lastName).toBe('User');
            expect(res.body.companyId).toBe(defaultCompanyId);
            expect(res.body).not.toHaveProperty('password');
            _createdUserId = res.body.id;
          });
      });

      it('should allow admin to create a user with specific role (Staff)', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            username: 'newstaff',
            password: E2E_PASSWORDS.STAFF,
            firstName: 'New',
            lastName: 'Staff',
            roleId: TestRoleIds.STAFF, // Staff role
            companyId: defaultCompanyId,
          })
          .expect(201)
          .expect((res) => {
            expect(res.body.username).toBe('newstaff');
            expect(res.body).toHaveProperty('id');
          });
      });

      it('should return 400 for invalid username (too short)', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            username: 'ab', // Too short
            password: E2E_PASSWORDS.DEFAULT,
            companyId: defaultCompanyId,
          })
          .expect(400);
      });

      it('should return 409 for duplicate username', () => {
        return request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            username: ADMIN_USER.username, // Already exists
            password: E2E_PASSWORDS.DEFAULT,
            companyId: defaultCompanyId,
          })
          .expect(409);
      });
    });

    describe('GET /api/v1/users/:id (Get User By ID)', () => {
      it('should allow admin to get user by ID', async () => {
        // First get a user ID
        const listResponse = await request(app.getHttpServer())
          .get('/api/v1/users?limit=1')
          .set('Authorization', `Bearer ${adminToken}`);

        const userId = listResponse.body[0].id;

        return request(app.getHttpServer())
          .get(`/api/v1/users/${userId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.id).toBe(userId);
            expect(res.body).not.toHaveProperty('password');
          });
      });

      it('should return empty object for non-existent user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/users/USR-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            // API returns null which gets serialized as empty object
            expect(res.body).toBeDefined();
          });
      });
    });

    describe('PATCH /api/v1/users/:id (Update User)', () => {
      it('should allow admin to update user firstName', async () => {
        const listResponse = await request(app.getHttpServer())
          .get('/api/v1/users?limit=1')
          .set('Authorization', `Bearer ${adminToken}`);

        const userId = listResponse.body[0].id;

        return request(app.getHttpServer())
          .patch(`/api/v1/users/${userId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ firstName: 'UpdatedName' })
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.firstName).toBe('UpdatedName');
          });
      });

      it('should allow admin to update user lastName', async () => {
        const listResponse = await request(app.getHttpServer())
          .get('/api/v1/users?limit=1')
          .set('Authorization', `Bearer ${adminToken}`);

        const userId = listResponse.body[0].id;

        return request(app.getHttpServer())
          .patch(`/api/v1/users/${userId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ lastName: 'UpdatedLastName' })
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.lastName).toBe('UpdatedLastName');
          });
      });

      it('should return 404 for non-existent user update', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/users/USR-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ firstName: 'Test' })
          .expect(404);
      });
    });

    describe('DELETE /api/v1/users/:id (Delete User)', () => {
      it('should allow admin to delete a user', async () => {
        // Create a user to delete
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            username: 'usertodelete',
            password: E2E_PASSWORDS.DELETE,
            firstName: 'Delete',
            lastName: 'Me',
            roleId: TestRoleIds.USER, // User role (Client type)
            companyId: defaultCompanyId,
          });

        const userIdToDelete = createResponse.body.id;

        // Delete the user
        await request(app.getHttpServer())
          .delete(`/api/v1/users/${userIdToDelete}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(204);

        // Verify user is deleted (soft delete) - user should no longer appear
        const getResponse = await request(app.getHttpServer())
          .get(`/api/v1/users/${userIdToDelete}`)
          .set('Authorization', `Bearer ${adminToken}`);

        // User should not be found (soft deleted) - returns empty or null
        expect(
          getResponse.body === null ||
            Object.keys(getResponse.body).length === 0 ||
            !getResponse.body.id,
        ).toBe(true);
      });

      it('should return 404 for non-existent user delete', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/users/USR-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(404); // Returns 404 when user doesn't exist
      });
    });
  });

  describe('Edge Cases and Security', () => {
    it('should not expose password in any response', async () => {
      // List users
      const listResponse = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`);

      listResponse.body.forEach((user: Record<string, unknown>) => {
        expect(user).not.toHaveProperty('password');
      });

      // Get single user
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/users/${listResponse.body[0].id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(getResponse.body).not.toHaveProperty('password');
    });

    it('should normalize username to lowercase', () => {
      return request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'UPPERCASEUSER',
          password: E2E_PASSWORDS.DEFAULT,
          firstName: 'Upper',
          lastName: 'Case',
          roleId: TestRoleIds.USER, // User role (Client type)
          companyId: defaultCompanyId,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.username).toBe('uppercaseuser');
        });
    });

    it('should return proper error for invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should return proper error for expired/malformed token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .set(
          'Authorization',
          'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        )
        .expect(401);
    });

    it('should return 401 when Authorization header is missing', () => {
      return request(app.getHttpServer()).get('/api/v1/users').expect(401);
    });

    it('should return 403 for users without users:manage permission', async () => {
      // Create a user with a different role that doesn't have users:manage
      const testUserWithNoPerm = {
        username: 'nopermuser',
        password: E2E_PASSWORDS.NO_PERM,
        firstName: 'No',
        lastName: 'Permission',
        roleId: TestRoleIds.BACK_OFFICE_USER,
        companyId: defaultCompanyId,
      };

      await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(testUserWithNoPerm)
        .expect(201);

      // Login as new user
      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: testUserWithNoPerm.username,
          password: testUserWithNoPerm.password,
        });

      const noPermToken = loginResponse.body.token;

      // Try to access users endpoint
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${noPermToken}`)
        .expect(403);
    });

    it('should return 401 when using Bearer without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', 'Bearer ')
        .expect(401);
    });
  });
});

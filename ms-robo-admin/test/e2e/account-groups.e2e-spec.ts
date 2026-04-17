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

import { AccountModule } from '@presentation/modules/account.module';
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

describe('Account Groups E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultCompanyId: string;

  // System Administrator - has full access via wildcard permission
  const ADMIN_USER = {
    username: 'admin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'System',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  };

  // Back Office User - has account-groups:read and account-groups:manage permissions
  const BACK_OFFICE_USER = {
    username: 'backoffice',
    password: E2E_PASSWORDS.BACK_OFFICE,
    firstName: 'BackOffice',
    lastName: 'User',
    roleId: TestRoleIds.BACK_OFFICE_USER,
  };

  // Regular User - should NOT have access to account group management
  const REGULAR_USER = {
    username: 'regularuser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Regular',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  // Trading Representative - should NOT have access to account group management
  const TRADING_REP_USER = {
    username: 'tradingrep',
    password: E2E_PASSWORDS.TRADING,
    firstName: 'Trading',
    lastName: 'Rep',
    roleId: TestRoleIds.TRADING_REPRESENTATIVE,
  };

  // Staff - should NOT have access to account group management
  const STAFF_USER = {
    username: 'staffuser',
    password: E2E_PASSWORDS.STAFF,
    firstName: 'Staff',
    lastName: 'User',
    roleId: TestRoleIds.STAFF,
  };

  let adminToken: string;
  let backOfficeToken: string;
  let regularUserToken: string;
  let tradingRepToken: string;
  let staffToken: string;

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
        AccountModule,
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

    // Create default company (required for users)
    defaultCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())`,
      [defaultCompanyId, 'Test Company'],
    );

    // Create test users with hashed passwords
    const users = [
      ADMIN_USER,
      BACK_OFFICE_USER,
      REGULAR_USER,
      TRADING_REP_USER,
      STAFF_USER,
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
      EntityTypes.ACCOUNT_GROUP,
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
    backOfficeToken = await loginAndGetToken(
      BACK_OFFICE_USER.username,
      BACK_OFFICE_USER.password,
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
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  describe('Authorization Tests - Non-Admin/Non-BackOffice Users Should Be Denied', () => {
    describe('GET /api/v1/account-groups (List Account Groups)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(403);
      });

      it('should return 401 without token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .expect(401);
      });
    });

    describe('POST /api/v1/account-groups (Create Account Group)', () => {
      const newAccountGroupData = {
        name: 'Unauthorized Test Group',
        category: 'Cash',
        tradeSource: 'INTERNAL',
      };

      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send(newAccountGroupData)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .send(newAccountGroupData)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${staffToken}`)
          .send(newAccountGroupData)
          .expect(403);
      });
    });

    describe('GET /api/v1/account-groups/:id (Get Account Group By ID)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups/AGR-00000001')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups/AGR-00000001')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });
    });

    describe('PATCH /api/v1/account-groups/:id (Update Account Group)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/account-groups/AGR-00000001')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ name: 'Updated Name' })
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/account-groups/AGR-00000001')
          .set('Authorization', `Bearer ${staffToken}`)
          .send({ name: 'Updated Name' })
          .expect(403);
      });
    });

    describe('DELETE /api/v1/account-groups/:id (Delete Account Group)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/account-groups/AGR-00000001')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/account-groups/AGR-00000001')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });
    });
  });

  describe('System Administrator - Full CRUD Access', () => {
    let createdAccountGroupId: string;

    describe('POST /api/v1/account-groups (Create Account Group)', () => {
      it('should allow admin to create a new account group', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Admin Cash Account',
            category: 'Cash',
            tradeSource: 'INTERNAL',
          })
          .expect(201)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.name).toBe('Admin Cash Account');
            expect(res.body.category).toBe('Cash');
            expect(res.body.tradeSource).toBe('INTERNAL');
            expect(res.body).toHaveProperty('createdAt');
            expect(res.body).toHaveProperty('updatedAt');
            createdAccountGroupId = res.body.id;
          });
      });

      it('should allow admin to create account group with Margin category', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Admin Margin Account',
            category: 'Margin',
            tradeSource: 'EXTERNAL',
          })
          .expect(201)
          .expect((res) => {
            expect(res.body.name).toBe('Admin Margin Account');
            expect(res.body.category).toBe('Margin');
            expect(res.body.tradeSource).toBe('EXTERNAL');
          });
      });

      it('should allow admin to create account group with Managed category', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Admin Managed Account',
            category: 'Managed',
            tradeSource: 'INTERNAL',
          })
          .expect(201)
          .expect((res) => {
            expect(res.body.name).toBe('Admin Managed Account');
            expect(res.body.category).toBe('Managed');
          });
      });
    });

    describe('GET /api/v1/account-groups (List Account Groups)', () => {
      it('should allow admin to list all account groups', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeGreaterThanOrEqual(3);
          });
      });

      it('should support pagination', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups?page=1&limit=2')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeLessThanOrEqual(2);
          });
      });

      it('should support filtering by category', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups?category=Cash')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            res.body.forEach((group: { category: string }) => {
              expect(group.category).toBe('Cash');
            });
          });
      });

      it('should support filtering by tradeSource', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups?tradeSource=INTERNAL')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            res.body.forEach((group: { tradeSource: string }) => {
              expect(group.tradeSource).toBe('INTERNAL');
            });
          });
      });

      it('should support sorting by name ASC', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups?orderBy=name&order=ASC')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            if (res.body.length > 1) {
              for (let i = 1; i < res.body.length; i++) {
                expect(res.body[i].name >= res.body[i - 1].name).toBe(true);
              }
            }
          });
      });

      it('should support sorting by createdAt DESC', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups?orderBy=createdAt&order=DESC')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeGreaterThan(0);
          });
      });
    });

    describe('GET /api/v1/account-groups/:id (Get Account Group By ID)', () => {
      it('should allow admin to get account group by ID', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/account-groups/${createdAccountGroupId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.id).toBe(createdAccountGroupId);
            expect(res.body).toHaveProperty('name');
            expect(res.body).toHaveProperty('category');
            expect(res.body).toHaveProperty('tradeSource');
          });
      });

      it('should return null/empty for non-existent account group', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups/AGR-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            // API returns null which gets serialized as empty
            expect(
              res.body === null || Object.keys(res.body).length === 0,
            ).toBe(true);
          });
      });
    });

    describe('PATCH /api/v1/account-groups/:id (Update Account Group)', () => {
      it('should allow admin to update account group name', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/account-groups/${createdAccountGroupId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Updated Cash Account Name' })
          .expect(200)
          .expect((res) => {
            expect(res.body.name).toBe('Updated Cash Account Name');
            expect(res.body.id).toBe(createdAccountGroupId);
          });
      });

      it('should allow admin to update account group category', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/account-groups/${createdAccountGroupId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ category: 'Margin' })
          .expect(200)
          .expect((res) => {
            expect(res.body.category).toBe('Margin');
          });
      });

      it('should allow admin to update account group tradeSource', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/account-groups/${createdAccountGroupId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ tradeSource: 'EXTERNAL' })
          .expect(200)
          .expect((res) => {
            expect(res.body.tradeSource).toBe('EXTERNAL');
          });
      });

      it('should allow admin to update multiple fields at once', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/account-groups/${createdAccountGroupId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Multi-Update Account',
            category: 'Cash',
            tradeSource: 'INTERNAL',
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.name).toBe('Multi-Update Account');
            expect(res.body.category).toBe('Cash');
            expect(res.body.tradeSource).toBe('INTERNAL');
          });
      });

      it('should return 404 for non-existent account group update', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/account-groups/AGR-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Test' })
          .expect(404);
      });
    });

    describe('DELETE /api/v1/account-groups/:id (Delete Account Group)', () => {
      let accountGroupToDelete: string;

      beforeAll(async () => {
        // Create an account group specifically for deletion test
        const response = await request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Account Group To Delete',
            category: 'Cash',
            tradeSource: 'INTERNAL',
          });
        accountGroupToDelete = response.body.id;
      });

      it('should allow admin to delete an account group', async () => {
        // Delete the account group
        await request(app.getHttpServer())
          .delete(`/api/v1/account-groups/${accountGroupToDelete}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(204);

        // Verify account group is deleted (soft delete) - should not be found
        const getResponse = await request(app.getHttpServer())
          .get(`/api/v1/account-groups/${accountGroupToDelete}`)
          .set('Authorization', `Bearer ${adminToken}`);

        // Account group should not be found (soft deleted) - returns null or empty
        expect(
          getResponse.body === null ||
            Object.keys(getResponse.body).length === 0,
        ).toBe(true);
      });

      it('should return 404 for non-existent account group delete', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/account-groups/AGR-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(404);
      });
    });
  });

  describe('Back Office User - Read/Manage Access', () => {
    let backOfficeCreatedAccountGroupId: string;

    describe('GET /api/v1/account-groups (List Account Groups)', () => {
      it('should allow back office user to list account groups', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200)
          .expect((res) => {
            expect(Array.isArray(res.body)).toBe(true);
          });
      });
    });

    describe('POST /api/v1/account-groups (Create Account Group)', () => {
      it('should allow back office user to create account group', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({
            name: 'BackOffice Created Group',
            category: 'Managed',
            tradeSource: 'INTERNAL',
          })
          .expect(201)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.name).toBe('BackOffice Created Group');
            backOfficeCreatedAccountGroupId = res.body.id;
          });
      });
    });

    describe('GET /api/v1/account-groups/:id (Get Account Group By ID)', () => {
      it('should allow back office user to get account group by ID', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/account-groups/${backOfficeCreatedAccountGroupId}`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body.id).toBe(backOfficeCreatedAccountGroupId);
          });
      });
    });

    describe('PATCH /api/v1/account-groups/:id (Update Account Group)', () => {
      it('should allow back office user to update account group', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/account-groups/${backOfficeCreatedAccountGroupId}`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({ name: 'BackOffice Updated Group' })
          .expect(200)
          .expect((res) => {
            expect(res.body.name).toBe('BackOffice Updated Group');
          });
      });
    });

    describe('DELETE /api/v1/account-groups/:id (Delete Account Group)', () => {
      it('should allow back office user to delete account group', async () => {
        // Create a new account group for deletion
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({
            name: 'BackOffice Group To Delete',
            category: 'Cash',
            tradeSource: 'INTERNAL',
          });

        const groupToDelete = createResponse.body.id;

        // Delete it
        await request(app.getHttpServer())
          .delete(`/api/v1/account-groups/${groupToDelete}`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(204);

        // Verify it's deleted
        const getResponse = await request(app.getHttpServer())
          .get(`/api/v1/account-groups/${groupToDelete}`)
          .set('Authorization', `Bearer ${backOfficeToken}`);

        expect(
          getResponse.body === null ||
            Object.keys(getResponse.body).length === 0,
        ).toBe(true);
      });
    });
  });

  describe('Edge Cases and Validation', () => {
    describe('Validation Errors', () => {
      it('should return 400 for missing required name field', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            category: 'Cash',
            tradeSource: 'INTERNAL',
          })
          .expect(400);
      });

      it('should return 400 for name exceeding max length', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'A'.repeat(201), // Max is 200
            category: 'Cash',
            tradeSource: 'INTERNAL',
          })
          .expect(400);
      });

      it('should return 400 for category exceeding max length', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Valid Name',
            category: 'A'.repeat(21), // Max is 20
            tradeSource: 'INTERNAL',
          })
          .expect(400);
      });

      it('should return 400 for tradeSource exceeding max length', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Valid Name',
            category: 'Cash',
            tradeSource: 'A'.repeat(21), // Max is 20
          })
          .expect(400);
      });

      it('should return 400 for non-whitelisted properties', () => {
        return request(app.getHttpServer())
          .post('/api/v1/account-groups')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Valid Name',
            category: 'Cash',
            tradeSource: 'INTERNAL',
            invalidField: 'should fail',
          })
          .expect(400);
      });
    });

    describe('Token Errors', () => {
      it('should return 401 for invalid token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set('Authorization', 'Bearer invalid-token')
          .expect(401);
      });

      it('should return 401 for expired/malformed token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .set(
            'Authorization',
            'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
          )
          .expect(401);
      });

      it('should return 401 for missing Authorization header', () => {
        return request(app.getHttpServer())
          .get('/api/v1/account-groups')
          .expect(401);
      });
    });
  });
});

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
import { AuthorizationModule } from '@presentation/modules/authorization.module';
import { PersistenceModule } from '@persistence/persistence.module';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';

import { authConfig, appConfig, redisConfig } from '@infrastructure/config';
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

// Helpers to reduce callback nesting depth (S3776)
function findByProp<T>(
  items: T[],
  key: keyof T,
  value: unknown,
): T | undefined {
  return items.find((item) => item[key] === value);
}

describe('Roles E2E Tests (Admin Only)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultCompanyId: string;

  const ADMIN_USER = {
    username: 'admin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'System',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  };

  const REGULAR_USER = {
    username: 'regularuser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Regular',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  const TRADING_REP_USER = {
    username: 'tradingrep',
    password: E2E_PASSWORDS.TRADING,
    firstName: 'Trading',
    lastName: 'Rep',
    roleId: TestRoleIds.TRADING_REPRESENTATIVE,
  };

  const STAFF_USER = {
    username: 'staffuser',
    password: E2E_PASSWORDS.STAFF,
    firstName: 'Staff',
    lastName: 'User',
    roleId: TestRoleIds.STAFF,
  };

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
          load: [authConfig, appConfig, databaseConfig, redisConfig],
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
        AuthorizationModule,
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
    describe('GET /api/v1/roles (List Roles)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/roles')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .get('/api/v1/roles')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .get('/api/v1/roles')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/roles')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(403);
      });

      it('should return 401 without token', () => {
        return request(app.getHttpServer()).get('/api/v1/roles').expect(401);
      });
    });

    describe('POST /api/v1/roles (Create Role)', () => {
      const newRoleData = {
        name: 'test-role',
        displayName: 'Test Role',
        description: 'A test role',
      };

      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send(newRoleData)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .send(newRoleData)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${staffToken}`)
          .send(newRoleData)
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send(newRoleData)
          .expect(403);
      });
    });

    describe('GET /api/v1/roles/:id (Get Role By ID)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/roles/${TestRoleIds.USER}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/roles/${TestRoleIds.USER}`)
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });
    });

    describe('PATCH /api/v1/roles/:id (Update Role)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/roles/${TestRoleIds.USER}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ displayName: 'Updated Name' })
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .patch(`/api/v1/roles/${TestRoleIds.USER}`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({ displayName: 'Updated Name' })
          .expect(403);
      });
    });

    describe('DELETE /api/v1/roles/:id (Delete Role)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/roles/ROLE-00000099')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for staff', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/roles/ROLE-00000099')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(403);
      });
    });

    describe('POST /api/v1/roles/:id/permissions (Add Permission)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/roles/${TestRoleIds.USER}/permissions`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ permissionCode: 'test:read' })
          .expect(403);
      });

      it('should return 403 for back office user', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/roles/${TestRoleIds.USER}/permissions`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({ permissionCode: 'test:read' })
          .expect(403);
      });
    });

    describe('DELETE /api/v1/roles/:id/permissions/:code (Remove Permission)', () => {
      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .delete(`/api/v1/roles/${TestRoleIds.USER}/permissions/test:read`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 403 for trading representative', () => {
        return request(app.getHttpServer())
          .delete(`/api/v1/roles/${TestRoleIds.USER}/permissions/test:read`)
          .set('Authorization', `Bearer ${tradingRepToken}`)
          .expect(403);
      });
    });
  });

  describe('System Administrator - Full Access', () => {
    let createdRoleId: string;

    describe('GET /api/v1/roles (List Roles)', () => {
      it('should allow admin to list all roles', async () => {
        const res = await request(app.getHttpServer())
          .get('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThanOrEqual(5); // 5 seeded roles
      });

      it('should return roles with correct structure', async () => {
        const res = await request(app.getHttpServer())
          .get('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        const role = res.body[0];
        expect(role).toHaveProperty('id');
        expect(role).toHaveProperty('name');
        expect(role).toHaveProperty('displayName');
        expect(role).toHaveProperty('isSystem');
        expect(role).toHaveProperty('createdAt');
      });

      it('should include permissions when requested', async () => {
        const res = await request(app.getHttpServer())
          .get('/api/v1/roles?includePermissions=true')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        const systemAdminRole = findByProp(
          res.body,
          'id',
          TestRoleIds.SYSTEM_ADMINISTRATOR,
        );
        expect(systemAdminRole).toBeDefined();
        expect(systemAdminRole).toHaveProperty('permissions');
        expect(Array.isArray((systemAdminRole as any).permissions)).toBe(true);
      });
    });

    describe('POST /api/v1/roles (Create Role)', () => {
      it('should allow admin to create a new role', async () => {
        const res = await request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'compliance-officer',
            displayName: 'Compliance Officer',
            description: 'Handles compliance and regulatory requirements',
          })
          .expect(201);

        expect(res.body).toHaveProperty('id');
        expect(res.body.name).toBe('compliance-officer');
        expect(res.body.displayName).toBe('Compliance Officer');
        expect(res.body.description).toBe(
          'Handles compliance and regulatory requirements',
        );
        expect(res.body.isSystem).toBe(false);
        createdRoleId = res.body.id;
      });

      it('should allow admin to create role with initial permissions', async () => {
        const res = await request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'audit-manager',
            displayName: 'Audit Manager',
            description: 'Manages audit processes',
            permissions: [
              { code: 'audit:read', scope: 'global' },
              { code: 'audit:manage', scope: 'company' },
            ],
          })
          .expect(201);

        expect(res.body.name).toBe('audit-manager');
        expect(res.body).toHaveProperty('permissions');
        expect(res.body.permissions).toHaveLength(2);
        expect(res.body.permissions[0]).toHaveProperty('code');
        expect(res.body.permissions[0]).toHaveProperty('scope');
      });

      it('should return 400 for missing required fields', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            displayName: 'Missing Name Role',
          })
          .expect(400);
      });

      it('should return 400 for empty name', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: '',
            displayName: 'Empty Name Role',
          })
          .expect(400);
      });

      it('should return 409 for duplicate role name', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'compliance-officer', // Already exists
            displayName: 'Duplicate Role',
          })
          .expect(409);
      });
    });

    describe('GET /api/v1/roles/:id (Get Role By ID)', () => {
      it('should allow admin to get role by ID', async () => {
        const res = await request(app.getHttpServer())
          .get(`/api/v1/roles/${TestRoleIds.USER}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(res.body).toHaveProperty('id');
        expect(res.body.id).toBe(TestRoleIds.USER);
        expect(res.body.name).toBe('user');
        expect(res.body).toHaveProperty('permissions');
      });

      it('should return role with permissions', async () => {
        const res = await request(app.getHttpServer())
          .get(`/api/v1/roles/${TestRoleIds.SYSTEM_ADMINISTRATOR}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(res.body.id).toBe(TestRoleIds.SYSTEM_ADMINISTRATOR);
        expect(res.body).toHaveProperty('permissions');
        expect(Array.isArray(res.body.permissions)).toBe(true);
        // System admin should have wildcard permission
        const wildcardPerm = findByProp(res.body.permissions, 'code', '*:*');
        expect(wildcardPerm).toBeDefined();
      });

      it('should return empty for non-existent role', async () => {
        const res = await request(app.getHttpServer())
          .get('/api/v1/roles/ROLE-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        // API returns null which gets serialized
        expect(
          res.body === null ||
            Object.keys(res.body).length === 0 ||
            !res.body.id,
        ).toBe(true);
      });
    });

    describe('PATCH /api/v1/roles/:id (Update Role)', () => {
      it('should allow admin to update role displayName', async () => {
        const res = await request(app.getHttpServer())
          .patch(`/api/v1/roles/${createdRoleId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ displayName: 'Senior Compliance Officer' })
          .expect(200);

        expect(res.body.id).toBe(createdRoleId);
        expect(res.body.displayName).toBe('Senior Compliance Officer');
      });

      it('should allow admin to update role description', async () => {
        const res = await request(app.getHttpServer())
          .patch(`/api/v1/roles/${createdRoleId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ description: 'Updated description for compliance role' })
          .expect(200);

        expect(res.body.description).toBe(
          'Updated description for compliance role',
        );
      });

      it('should allow admin to update non-system role name', async () => {
        const res = await request(app.getHttpServer())
          .patch(`/api/v1/roles/${createdRoleId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'compliance-lead' })
          .expect(200);

        expect(res.body.name).toBe('compliance-lead');
      });

      it('should not allow changing system role name', async () => {
        const res = await request(app.getHttpServer())
          .patch(`/api/v1/roles/${TestRoleIds.SYSTEM_ADMINISTRATOR}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'super-admin' });

        // System roles cannot have their name changed - should return error
        expect([400, 403, 409]).toContain(res.status);
      });

      it('should return 404 for non-existent role update', () => {
        return request(app.getHttpServer())
          .patch('/api/v1/roles/ROLE-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ displayName: 'Test' })
          .expect(404);
      });
    });

    describe('POST /api/v1/roles/:id/permissions (Add Permission)', () => {
      let testRoleId: string;

      beforeAll(async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'permission-test-role',
            displayName: 'Permission Test Role',
          });
        testRoleId = response.body.id;
      });

      it('should allow admin to add permission to role', async () => {
        const res = await request(app.getHttpServer())
          .post(`/api/v1/roles/${testRoleId}/permissions`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            permissionCode: 'reports:read',
            scope: 'global',
          })
          .expect(201);

        expect(res.body.code).toBe('reports:read');
        expect(res.body.resource).toBe('reports');
        expect(res.body.action).toBe('read');
        expect(res.body.scope).toBe('global');
      });

      it('should allow adding permission with company scope', async () => {
        const res = await request(app.getHttpServer())
          .post(`/api/v1/roles/${testRoleId}/permissions`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            permissionCode: 'reports:manage',
            scope: 'company',
          })
          .expect(201);

        expect(res.body.code).toBe('reports:manage');
        expect(res.body.scope).toBe('company');
      });

      it('should allow adding permission with default scope', async () => {
        const res = await request(app.getHttpServer())
          .post(`/api/v1/roles/${testRoleId}/permissions`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            permissionCode: 'analytics:read',
          })
          .expect(201);

        expect(res.body.code).toBe('analytics:read');
        expect(res.body).toHaveProperty('scope');
      });

      it('should return 400 for missing permission code', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/roles/${testRoleId}/permissions`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            scope: 'global',
          })
          .expect(400);
      });

      it('should return 404 for non-existent role', () => {
        return request(app.getHttpServer())
          .post('/api/v1/roles/ROLE-99999999/permissions')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            permissionCode: 'test:read',
          })
          .expect(404);
      });
    });

    describe('DELETE /api/v1/roles/:id/permissions/:code (Remove Permission)', () => {
      let permTestRoleId: string;

      beforeAll(async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'perm-delete-test-role',
            displayName: 'Perm Delete Test Role',
          });
        permTestRoleId = response.body.id;
      });

      it('should allow admin to remove permission from role', async () => {
        await request(app.getHttpServer())
          .post(`/api/v1/roles/${permTestRoleId}/permissions`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            permissionCode: 'temp:delete',
            scope: 'global',
          });

        return request(app.getHttpServer())
          .delete(`/api/v1/roles/${permTestRoleId}/permissions/temp:delete`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(204);
      });

      it('should return 404 for non-existent role', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/roles/ROLE-99999999/permissions/test:read')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(404);
      });

      it('should return 404 for non-existent permission on role', () => {
        return request(app.getHttpServer())
          .delete(
            `/api/v1/roles/${permTestRoleId}/permissions/nonexistent:read`,
          )
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(404);
      });
    });

    describe('DELETE /api/v1/roles/:id (Delete Role)', () => {
      it('should allow admin to delete a non-system role', async () => {
        // Create a role to delete
        const createResponse = await request(app.getHttpServer())
          .post('/api/v1/roles')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'role-to-delete',
            displayName: 'Role To Delete',
          });

        const roleIdToDelete = createResponse.body.id;

        // Delete the role
        await request(app.getHttpServer())
          .delete(`/api/v1/roles/${roleIdToDelete}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(204);

        // Verify role is deleted (soft delete)
        const getResponse = await request(app.getHttpServer())
          .get(`/api/v1/roles/${roleIdToDelete}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(
          getResponse.body === null ||
            Object.keys(getResponse.body).length === 0 ||
            !getResponse.body.id,
        ).toBe(true);
      });

      it('should not allow deleting system roles', async () => {
        const res = await request(app.getHttpServer())
          .delete(`/api/v1/roles/${TestRoleIds.SYSTEM_ADMINISTRATOR}`)
          .set('Authorization', `Bearer ${adminToken}`);

        // System roles cannot be deleted - should return error
        expect([400, 403, 409]).toContain(res.status);
      });

      it('should return 404 for non-existent role delete', () => {
        return request(app.getHttpServer())
          .delete('/api/v1/roles/ROLE-99999999')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(404);
      });
    });
  });

  describe('Edge Cases and Security', () => {
    it('should return proper error for invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/roles')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should return proper error for expired/malformed token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/roles')
        .set(
          'Authorization',
          'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        )
        .expect(401);
    });

    it('should reject requests without Authorization header', () => {
      return request(app.getHttpServer())
        .post('/api/v1/roles')
        .send({
          name: 'unauthorized-role',
          displayName: 'Unauthorized Role',
        })
        .expect(401);
    });

    it('should validate permission code format', () => {
      return request(app.getHttpServer())
        .post('/api/v1/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'validation-test',
          displayName: 'Validation Test',
          permissions: [{ code: '' }], // Empty code should fail
        })
        .expect(400);
    });

    it('should handle multiple concurrent role creations', async () => {
      const roles = [
        { name: 'concurrent-role-1', displayName: 'Concurrent Role 1' },
        { name: 'concurrent-role-2', displayName: 'Concurrent Role 2' },
        { name: 'concurrent-role-3', displayName: 'Concurrent Role 3' },
      ];

      const promises: any[] = [];
      for (const role of roles) {
        promises.push(
          request(app.getHttpServer())
            .post('/api/v1/roles')
            .set('Authorization', `Bearer ${adminToken}`)
            .send(role),
        );
      }

      const results = await Promise.all(promises);

      const ids: string[] = [];
      for (const res of results) {
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('id');
        ids.push(res.body.id);
      }

      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });
});

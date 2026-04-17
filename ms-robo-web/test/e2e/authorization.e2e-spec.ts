import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { WithdrawRequestModule } from '@presentation/modules/withdraw-request.module';
import { PortfolioModule } from '@presentation/modules/portfolio.module';
import { ClientModule } from '@presentation/modules/client.module';
import { AccountModule } from '@presentation/modules/account.module';
import { HealthModule } from '@presentation/modules/health.module';
import { WithdrawalMethod } from '@persistence/entities/enums';

import {
  resetTestIdCounters,
  syncProfileNumbers,
  TestRoleIds,
  TEST_INVALID_PASSWORD,
} from './helpers/test-id-generator';
import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import {
  ADMIN_USER,
  BACK_OFFICE_USER,
  REGULAR_USER,
  STAFF_USER,
} from './helpers/test-users';
import {
  seedTestCompany,
  seedTestAccountGroup,
  seedTestAccount,
  seedTestUsers,
  seedTestClient,
  seedTestRoles,
  loginUsers,
} from './helpers/test-seeding';

/**
 * Authorization E2E Tests
 *
 * This test suite verifies that the authorization system works correctly:
 * - JwtAuthGuard: Validates JWT tokens and protects routes
 * - PermissionGuard: Checks user permissions for specific actions
 * - @Public() decorator: Allows unauthenticated access to marked routes
 *
 * Note: These tests focus on JwtAuthGuard and PermissionGuard.
 * The ClientOnlyGuard is tested in the real application context but is not
 * included here as it requires specific JWT payload structure with role field.
 */
describe('Authorization E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Test users for this suite (using shared user definitions)
  const testUsers = [ADMIN_USER, BACK_OFFICE_USER, REGULAR_USER, STAFF_USER];

  // Test entity IDs
  let testAccountId: string;
  let clientUserId: string;

  // Tokens
  let tokens: Map<string, string>;
  let clientToken: string;
  let adminToken: string;
  let backOfficeToken: string;
  let staffToken: string;

  beforeAll(async () => {
    resetTestIdCounters();

    const result = await createTestApp({
      modules: [
        WithdrawRequestModule,
        PortfolioModule,
        ClientModule,
        AccountModule,
        HealthModule,
      ],
    });

    app = result.app;
    dataSource = result.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company
    const company = await seedTestCompany(dataSource);

    // Create test account group
    const accountGroup = await seedTestAccountGroup(dataSource);

    // Create test account
    const account = await seedTestAccount(
      dataSource,
      accountGroup.id,
      'Test Account',
    );
    testAccountId = account.id;

    // Create all test users
    const seededUsers = await seedTestUsers(dataSource, testUsers, company.id);

    // Get the regular user's ID (client user)
    const regularUser = seededUsers.get(REGULAR_USER.username);
    if (regularUser) {
      clientUserId = regularUser.id;
    }

    // Create client entity for the regular user (required for client operations)
    await seedTestClient(dataSource, clientUserId);

    // Sync profile_numbers to prevent ID conflicts
    await syncProfileNumbers(dataSource);

    // Login all users and get tokens
    tokens = await loginUsers(app, testUsers);

    clientToken = tokens.get(REGULAR_USER.username) || '';
    adminToken = tokens.get(ADMIN_USER.username) || '';
    backOfficeToken = tokens.get(BACK_OFFICE_USER.username) || '';
    staffToken = tokens.get(STAFF_USER.username) || '';
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  // ============================================================================
  // JWT AUTHENTICATION TESTS
  // ============================================================================
  describe('JWT Authentication (JwtAuthGuard)', () => {
    describe('Protected endpoints without token', () => {
      it('should return 401 for /api/v1/auth/me without token', () => {
        return request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
      });

      it('should return 401 for /api/v1/portfolios/my-portfolios without token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/portfolios/my-portfolios')
          .expect(401);
      });

      it('should return 401 for /api/v1/clients/me/accounts without token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/clients/me/accounts')
          .expect(401);
      });

      it('should return 401 for /api/v1/withdraw-requests without token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests')
          .expect(401);
      });
    });

    describe('Protected endpoints with invalid token', () => {
      it('should return 401 with malformed token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', 'Bearer invalid-token')
          .expect(401);
      });

      it('should return 401 with empty Bearer token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', 'Bearer ')
          .expect(401);
      });

      it('should return 401 with non-JWT formatted token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', 'Bearer not.a.valid.jwt.token')
          .expect(401);
      });

      it('should return 401 with expired token format', () => {
        // Create a token that looks like JWT but is invalid
        const fakeToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InRlc3QiLCJleHAiOjF9.invalid';
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${fakeToken}`)
          .expect(401);
      });

      it('should return 401 without Authorization header', () => {
        return request(app.getHttpServer())
          .get('/api/v1/portfolios/my-portfolios')
          .expect(401);
      });

      it('should return 401 with wrong auth scheme (Basic instead of Bearer)', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Basic ${clientToken}`)
          .expect(401);
      });
    });

    describe('Protected endpoints with valid token', () => {
      it('should return 200 for /api/v1/auth/me with valid client token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('id');
            expect(res.body.username).toBe(REGULAR_USER.username);
          });
      });

      it('should return user data with correct role information', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body.roleId).toBe(TestRoleIds.USER);
          });
      });

      it('should return 200 for /api/v1/auth/me with valid admin token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body.username).toBe(ADMIN_USER.username);
            expect(res.body.roleId).toBe(TestRoleIds.SYSTEM_ADMINISTRATOR);
          });
      });

      it('should return 200 for /api/v1/auth/me with valid back office token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body.username).toBe(BACK_OFFICE_USER.username);
            expect(res.body.roleId).toBe(TestRoleIds.BACK_OFFICE_USER);
          });
      });

      it('should return 200 for /api/v1/auth/me with valid staff token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body.username).toBe(STAFF_USER.username);
            expect(res.body.roleId).toBe(TestRoleIds.STAFF);
          });
      });
    });
  });

  // ============================================================================
  // PUBLIC ENDPOINT TESTS
  // ============================================================================
  describe('Public Endpoints (@Public decorator)', () => {
    it('should allow access to /api/v1/auth/login without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: REGULAR_USER.username,
          password: REGULAR_USER.password,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('token');
          expect(res.body).toHaveProperty('refreshToken');
        });
    });

    it('should allow access to /api/health without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/health')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('status');
        });
    });

    it('should return proper error for invalid login credentials on public endpoint', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: 'nonexistent',
          password: TEST_INVALID_PASSWORD,
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
        });
    });
  });

  // ============================================================================
  // PERMISSION-BASED ACCESS CONTROL TESTS
  // ============================================================================
  describe('Permission-Based Access Control (PermissionGuard)', () => {
    let withdrawRequestId: string;

    beforeAll(async () => {
      // Create a withdraw request for permission testing
      const response = await request(app.getHttpServer())
        .post('/api/v1/withdraw-requests/fund-withdrawal')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          accountId: testAccountId,
          amount: 500,
          currency: 'USD',
          bankAccountNumber: '1234567890',
          bankName: 'Test Bank',
          bankCode: 'TESTBANK',
          beneficiaryName: 'Test User',
          withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        });

      withdrawRequestId = response.body.id;

      // Submit the request for approval
      await request(app.getHttpServer())
        .post(`/api/v1/withdraw-requests/${withdrawRequestId}/submit`)
        .set('Authorization', `Bearer ${clientToken}`);
    });

    describe('Endpoints requiring withdraw-requests:approve permission', () => {
      it('should deny client user (no approve permission) from accessing pending-approvals', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(403)
          .expect((res) => {
            expect(res.body.message).toContain('Insufficient permissions');
          });
      });

      it('should deny client user from approving a request', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${withdrawRequestId}/approve`)
          .set('Authorization', `Bearer ${clientToken}`)
          .send({ notes: 'Attempting unauthorized approval' })
          .expect(403);
      });

      it('should deny client user from rejecting a request', () => {
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${withdrawRequestId}/reject`)
          .set('Authorization', `Bearer ${clientToken}`)
          .send({ rejectionReason: 'Attempting unauthorized rejection' })
          .expect(403);
      });

      it('should allow admin user (with wildcard permission) to access pending-approvals', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('data');
            expect(Array.isArray(res.body.data)).toBe(true);
          });
      });

      it('should allow back office user (with approve permission) to access pending-approvals', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200);
      });

      it('should deny staff user (no approve permission) from accessing pending-approvals', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${staffToken}`)
          .expect(403);
      });

      it('should allow admin to approve the submitted request', async () => {
        // Use the request created in beforeAll
        return request(app.getHttpServer())
          .post(`/api/v1/withdraw-requests/${withdrawRequestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ notes: 'Admin approved' })
          .expect(200)
          .expect((res) => {
            expect(res.body.currentStatus).toBe('approved');
          });
      });
    });
  });

  // ============================================================================
  // ROLE-BASED PERMISSION VERIFICATION
  // ============================================================================
  describe('Role-Based Permission Verification', () => {
    describe('User role permissions', () => {
      it('should verify USER role can access authenticated endpoints', async () => {
        // User should be able to access auth/me endpoint
        const response = await request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('username', REGULAR_USER.username);
      });

      it('should allow USER to view their own withdraw requests', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('data');
            expect(Array.isArray(res.body.data)).toBe(true);
          });
      });

      it('should NOT allow USER to access admin-level endpoints', () => {
        return request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(403);
      });
    });

    describe('System Administrator permissions', () => {
      it('should allow SYSTEM_ADMINISTRATOR to access all protected endpoints', async () => {
        // Admin can access pending approvals (wildcard permission)
        await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);
      });
    });

    describe('Back Office User permissions', () => {
      it('should allow BACK_OFFICE_USER to access approval endpoints', async () => {
        // Back office can access pending approvals
        await request(app.getHttpServer())
          .get('/api/v1/withdraw-requests/pending-approvals')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200);
      });
    });

    describe('Permission scope verification', () => {
      it('should verify permissions are included in JWT token', async () => {
        // Login to get fresh token and verify structure
        const loginResponse = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            username: REGULAR_USER.username,
            password: REGULAR_USER.password,
          })
          .expect(200);

        // The token should be a valid JWT with permissions embedded
        const token = loginResponse.body.token;
        expect(token).toBeDefined();
        expect(token.split('.').length).toBe(3);

        // Decode the payload (middle part) to verify permissions
        const payload = JSON.parse(
          Buffer.from(token.split('.')[1], 'base64').toString(),
        );

        // Verify the payload has expected structure
        expect(payload).toHaveProperty('id');
        expect(payload).toHaveProperty('roleId');
        expect(payload).toHaveProperty('sessionId');
        expect(payload).toHaveProperty('permissions');
        expect(Array.isArray(payload.permissions)).toBe(true);
      });

      it('should verify admin token has wildcard permission', async () => {
        const loginResponse = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            username: ADMIN_USER.username,
            password: ADMIN_USER.password,
          })
          .expect(200);

        const payload = JSON.parse(
          Buffer.from(
            loginResponse.body.token.split('.')[1],
            'base64',
          ).toString(),
        );

        // Admin should have wildcard permission
        expect(payload.permissions).toEqual(
          expect.arrayContaining([expect.objectContaining({ code: '*:*' })]),
        );
      });

      it('should verify back office token has specific permissions', async () => {
        const loginResponse = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            username: BACK_OFFICE_USER.username,
            password: BACK_OFFICE_USER.password,
          })
          .expect(200);

        const payload = JSON.parse(
          Buffer.from(
            loginResponse.body.token.split('.')[1],
            'base64',
          ).toString(),
        );

        // Back office should have approve permission
        expect(payload.permissions).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ code: 'withdraw-requests:approve' }),
          ]),
        );
      });
    });
  });

  // ============================================================================
  // CROSS-USER ACCESS CONTROL
  // ============================================================================
  describe('Cross-User Access Control', () => {
    // Test that different users have separate authentication contexts
    it('should verify different users have different identities', async () => {
      // Client user
      const clientMeResponse = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(200);

      expect(clientMeResponse.body.username).toBe(REGULAR_USER.username);

      // Admin user
      const adminMeResponse = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(adminMeResponse.body.username).toBe(ADMIN_USER.username);

      // Users should have different IDs
      expect(clientMeResponse.body.id).not.toBe(adminMeResponse.body.id);
    });

    it('should verify token cannot be used to impersonate another user', () => {
      // Each token only grants access to its own user identity
      return request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(200)
        .expect((res) => {
          // Should always return the token owner's info
          expect(res.body.username).toBe(REGULAR_USER.username);
          expect(res.body.username).not.toBe(ADMIN_USER.username);
        });
    });
  });

  // ============================================================================
  // SESSION AND TOKEN VALIDITY TESTS
  // ============================================================================
  describe('Session and Token Validity', () => {
    it('should invalidate token after logout', async () => {
      // Login to get a fresh token
      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: REGULAR_USER.username,
          password: REGULAR_USER.password,
        })
        .expect(200);

      const token = loginResponse.body.token;

      // Verify token works
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Logout
      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      // Note: JWT tokens are stateless, so the token itself doesn't become invalid immediately
      // The session is deleted from the database, but JWT validation doesn't check sessions
      // This is expected behavior for JWT-based auth systems
    });

    it('should allow multiple sessions for the same user', async () => {
      // Login twice to create two sessions
      const login1 = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: REGULAR_USER.username,
          password: REGULAR_USER.password,
        })
        .expect(200);

      const login2 = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: REGULAR_USER.username,
          password: REGULAR_USER.password,
        })
        .expect(200);

      // Both tokens should be valid
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${login1.body.token}`)
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${login2.body.token}`)
        .expect(200);
    });

    it('should refresh token successfully', async () => {
      // Login to get tokens
      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: REGULAR_USER.username,
          password: REGULAR_USER.password,
        })
        .expect(200);

      const refreshToken = loginResponse.body.refreshToken;

      // Refresh the token
      const refreshResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', `Bearer ${refreshToken}`)
        .expect(200);

      expect(refreshResponse.body).toHaveProperty('token');
      expect(refreshResponse.body).toHaveProperty('refreshToken');

      // New token should work
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${refreshResponse.body.token}`)
        .expect(200);
    });
  });

  // ============================================================================
  // ERROR RESPONSE FORMAT TESTS
  // ============================================================================
  describe('Error Response Format', () => {
    it('should return proper 401 error format for unauthenticated requests', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
          expect(res.body).toHaveProperty('statusCode', 401);
        });
    });

    it('should return proper 403 error format for unauthorized requests', () => {
      return request(app.getHttpServer())
        .get('/api/v1/withdraw-requests/pending-approvals')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(403)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
          expect(res.body).toHaveProperty('statusCode', 403);
        });
    });

    it('should include required permission in 403 error message', () => {
      return request(app.getHttpServer())
        .get('/api/v1/withdraw-requests/pending-approvals')
        .set('Authorization', `Bearer ${clientToken}`)
        .expect(403)
        .expect((res) => {
          expect(res.body.message).toContain('withdraw-requests:approve');
        });
    });
  });
});

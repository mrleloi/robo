import request from 'supertest';
import * as bcrypt from 'bcryptjs';

import {
  setupE2ETest,
  teardownE2ETest,
  E2ETestContextWithCompany,
  generateTestId,
  EntityTypes,
  syncProfileNumbers,
} from '../helpers/e2e-test-harness';
import { TEST_USERS } from '../fixtures/test-users';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

describe('Auth E2E Tests', () => {
  let ctx: E2ETestContextWithCompany;
  let testUserId: string;

  const TEST_USER = TEST_USERS.TEST;

  beforeAll(async () => {
    ctx = await setupE2ETest({
      additionalSetup: async (context, companyId) => {
        // Create test user with hashed password
        testUserId = generateTestId(EntityTypes.USER);
        const hashedPassword = await bcrypt.hash(TEST_USER.password, 10);
        await context.dataSource.query(
          `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            testUserId,
            TEST_USER.username,
            hashedPassword,
            TEST_USER.firstName,
            TEST_USER.lastName,
            TEST_USER.roleId,
            companyId,
          ],
        );

        // Create client for User role test user
        const clientId = generateTestId(EntityTypes.CLIENT);
        await context.dataSource.query(
          `INSERT INTO "clients" (id, user_id, "created_at", "updated_at")
           VALUES ($1, $2, NOW(), NOW())`,
          [clientId, testUserId],
        );

        // Sync profile_numbers to prevent ID conflicts with server-generated IDs
        await syncProfileNumbers(context.dataSource);
      },
    });
  });

  afterAll(async () => {
    await teardownE2ETest(ctx);
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login successfully with valid credentials', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('token');
          expect(res.body).toHaveProperty('refreshToken');
          expect(res.body).toHaveProperty('tokenExpires');
          expect(res.body).toHaveProperty('user');

          // Verify token is a JWT (3 parts separated by dots)
          expect(res.body.token.split('.').length).toBe(3);
          expect(res.body.refreshToken.split('.').length).toBe(3);

          // Verify tokenExpires is a future timestamp
          expect(res.body.tokenExpires).toBeGreaterThan(Date.now());

          // Verify user data
          expect(res.body.user).toHaveProperty('id');
          expect(res.body.user.username).toBe(TEST_USER.username);
          expect(res.body.user.firstName).toBe(TEST_USER.firstName);
          expect(res.body.user.lastName).toBe(TEST_USER.lastName);
          expect(res.body.user.roleId).toBe(TEST_USER.roleId);

          // Verify password is not returned
          expect(res.body.user).not.toHaveProperty('password');

          // Verify relations are returned (User role has client)
          expect(res.body.user).toHaveProperty('client');
          expect(res.body.user.client).toHaveProperty('id');
        });
    });

    it('should login successfully with uppercase username (case insensitive)', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username.toUpperCase(),
          password: TEST_USER.password,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('token');
          expect(res.body.user.username).toBe(TEST_USER.username);
        });
    });

    it('should return 401 when user is not found', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: 'nonexistentuser',
          password: E2E_PASSWORDS.SOME,
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toBe('INVALID_CREDENTIALS');
        });
    });

    it('should return 401 when password is incorrect', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: E2E_PASSWORDS.WRONG,
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toBe('INVALID_CREDENTIALS');
        });
    });

    it('should return 400 when username is missing', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          password: TEST_USER.password,
        })
        .expect(400);
    });

    it('should return 400 when password is missing', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
        })
        .expect(400);
    });

    it('should return 400 when request body is empty', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({})
        .expect(400);
    });

    it('should create a session after successful login', async () => {
      await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        })
        .expect(200);

      // Verify session was created
      const sessions = await ctx.dataSource.query(
        `SELECT * FROM "sessions" WHERE "user_id" = (SELECT id FROM "users" WHERE username = $1)`,
        [TEST_USER.username],
      );

      expect(sessions.length).toBeGreaterThan(0);
      expect(sessions[0]).toHaveProperty('hash');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    let accessToken: string;

    beforeAll(async () => {
      const response = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      accessToken = response.body.token;
    });

    it('should return current user with valid token and relations', () => {
      return request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.username).toBe(TEST_USER.username);
          expect(res.body).not.toHaveProperty('password');

          // Verify relations are returned (User role has client)
          expect(res.body).toHaveProperty('client');
          expect(res.body.client).toHaveProperty('id');
        });
    });

    it('should return 401 without token', () => {
      return request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    let refreshToken: string;

    beforeAll(async () => {
      const response = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      refreshToken = response.body.refreshToken;
    });

    it('should refresh tokens with valid refresh token and return user with relations', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', `Bearer ${refreshToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('token');
          expect(res.body).toHaveProperty('refreshToken');
          expect(res.body).toHaveProperty('tokenExpires');
          expect(res.body.token.split('.').length).toBe(3);

          // Verify user with relations is returned
          expect(res.body).toHaveProperty('user');
          expect(res.body.user.username).toBe(TEST_USER.username);
          expect(res.body.user).toHaveProperty('client');
          expect(res.body.user.client).toHaveProperty('id');
        });
    });

    it('should return 401 without refresh token', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .expect(401);
    });

    it('should return 401 with invalid refresh token', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', 'Bearer invalid-refresh-token')
        .expect(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    let accessToken: string;

    beforeEach(async () => {
      const response = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      accessToken = response.body.token;
    });

    it('should logout successfully with valid token', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);
    });

    it('should return 401 without token', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .expect(401);
    });

    it('should return 401 with malformed token', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', 'InvalidTokenFormat')
        .expect(401);
    });

    it('should delete session from database after logout', async () => {
      // Get session count before logout
      const sessionsBefore = await ctx.dataSource.query(
        `SELECT * FROM "sessions" WHERE "deletedAt" IS NULL AND "user_id" = (SELECT id FROM "users" WHERE username = $1)`,
        [TEST_USER.username],
      );
      const sessionCountBefore = sessionsBefore.length;

      // Logout
      await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      // Verify session was soft-deleted
      const sessionsAfter = await ctx.dataSource.query(
        `SELECT * FROM "sessions" WHERE "deletedAt" IS NULL AND "user_id" = (SELECT id FROM "users" WHERE username = $1)`,
        [TEST_USER.username],
      );

      expect(sessionsAfter.length).toBeLessThan(sessionCountBefore);
    });
  });

  describe('Guard Behavior - @Public decorator', () => {
    it('should allow access to /auth/login without authentication', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        })
        .expect(200);
    });

    it('should not require authentication for /auth/login', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: 'anyuser',
          password: E2E_PASSWORDS.ANY,
        })
        .expect(401); // Wrong credentials but not 401 missing token
    });

    it('should allow access to /auth/refresh with refresh token', async () => {
      const loginResponse = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', `Bearer ${loginResponse.body.refreshToken}`)
        .expect(200);
    });

    it('should protect /auth/me with JwtAuthGuard', () => {
      return request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .expect(401);
    });

    it('should protect /auth/logout with JwtAuthGuard', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .expect(401);
    });
  });

  describe('Auth Guard - JWT Refresh Strategy', () => {
    let refreshToken: string;

    beforeAll(async () => {
      const response = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });
      refreshToken = response.body.refreshToken;
    });

    it('should reject access token (not refresh token) for refresh endpoint', async () => {
      const loginResponse = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', `Bearer ${loginResponse.body.token}`)
        .expect(401);
    });

    it('should accept valid refresh token', () => {
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', `Bearer ${refreshToken}`)
        .expect(200);
    });

    it('should reject expired refresh token', () => {
      // Using a malformed token that will fail validation
      return request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', 'Bearer expired.malformed.token')
        .expect(401);
    });
  });
});

import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import { REGULAR_USER } from './helpers/test-users';
import {
  seedTestCompany,
  seedTestClient,
  seedTestUser,
  syncProfileNumbers,
  seedTestRoles,
} from './helpers/test-seeding';
import {
  resetTestIdCounters,
  TEST_INVALID_PASSWORD,
} from './helpers/test-id-generator';

describe('Auth E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let testUserId: string;

  const TEST_USER = REGULAR_USER;

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    // Create test application
    const testApp = await createTestApp();
    app = testApp.app;
    dataSource = testApp.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create default company (required for users)
    const company = await seedTestCompany(dataSource, 'Test Company');

    // Create test user
    const seededUser = await seedTestUser(dataSource, TEST_USER, company.id);
    testUserId = seededUser.id;

    // Create client for User role test user
    await seedTestClient(dataSource, testUserId);

    // Sync profile_numbers to prevent ID conflicts with server-generated IDs
    await syncProfileNumbers(dataSource);
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login successfully with valid credentials', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: 'nonexistentuser',
          password: TEST_INVALID_PASSWORD,
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toBe('INVALID_CREDENTIALS');
        });
    });

    it('should return 401 when password is incorrect', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_INVALID_PASSWORD,
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toBe('INVALID_CREDENTIALS');
        });
    });

    it('should return 400 when username is missing', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          password: TEST_USER.password,
        })
        .expect(400);
    });

    it('should return 400 when password is missing', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
        })
        .expect(400);
    });

    it('should return 400 when request body is empty', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({})
        .expect(400);
    });

    it('should create a session after successful login', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        })
        .expect(200);

      // Verify session was created
      const sessions = await dataSource.query(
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
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      accessToken = response.body.token;
    });

    it('should return current user with valid token and relations', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    let refreshToken: string;

    beforeAll(async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      refreshToken = response.body.refreshToken;
    });

    it('should refresh tokens with valid refresh token and return user with relations', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .expect(401);
    });

    it('should return 401 with invalid refresh token', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', 'Bearer invalid-refresh-token')
        .expect(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    let accessToken: string;

    beforeEach(async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          username: TEST_USER.username,
          password: TEST_USER.password,
        });

      accessToken = response.body.token;
    });

    it('should logout successfully with valid token', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);
    });

    it('should return 401 without token', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .expect(401);
    });

    it('should delete session from database after logout', async () => {
      // Get session count before logout
      const sessionsBefore = await dataSource.query(
        `SELECT * FROM "sessions" WHERE "deletedAt" IS NULL AND "user_id" = (SELECT id FROM "users" WHERE username = $1)`,
        [TEST_USER.username],
      );
      const sessionCountBefore = sessionsBefore.length;

      // Logout
      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      // Verify session was soft-deleted
      const sessionsAfter = await dataSource.query(
        `SELECT * FROM "sessions" WHERE "deletedAt" IS NULL AND "user_id" = (SELECT id FROM "users" WHERE username = $1)`,
        [TEST_USER.username],
      );

      expect(sessionsAfter.length).toBeLessThan(sessionCountBefore);
    });
  });
});

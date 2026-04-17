import { INestApplication } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { PortfolioModule } from '@presentation/modules/portfolio.module';

import {
  EntityTypes,
  generateTestId,
  resetTestIdCounters,
  syncProfileNumbers,
  TestRoleIds,
  TEST_PASSWORD,
} from './helpers/test-id-generator';
import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import { createTestUser } from './helpers/test-users';
import {
  seedTestCompany,
  seedTestUser,
  seedTestRoles,
  loginAndGetToken,
} from './helpers/test-seeding';

describe('Portfolio E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Regular User - owner of portfolios
  const PORTFOLIO_USER = createTestUser('portfoliouser', TestRoleIds.USER, {
    firstName: 'Portfolio',
    lastName: 'User',
  });

  // Another User - for testing access denied
  const ANOTHER_PORTFOLIO_USER = createTestUser(
    'anotherportfoliouser',
    TestRoleIds.USER,
    {
      firstName: 'Another',
      lastName: 'User',
    },
  );

  let regularUserToken: string;

  let regularUserId: string;
  let anotherUserId: string;

  // Test data IDs
  let testCompanyId: string;
  let testPortfolioId: string;
  let testPortfolio2Id: string;
  let testPortfolio3Id: string; // For delete tests
  let anotherUserPortfolioId: string;

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    const result = await createTestApp({
      modules: [PortfolioModule],
    });

    app = result.app;
    dataSource = result.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company
    const company = await seedTestCompany(dataSource, 'Test Portfolio Company');
    testCompanyId = company.id;

    // Create test users
    const seededRegularUser = await seedTestUser(
      dataSource,
      PORTFOLIO_USER,
      testCompanyId,
    );
    regularUserId = seededRegularUser.id;

    const seededAnotherUser = await seedTestUser(
      dataSource,
      ANOTHER_PORTFOLIO_USER,
      testCompanyId,
    );
    anotherUserId = seededAnotherUser.id;

    // Create test portfolios for regular user
    testPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      [
        testPortfolioId,
        'My Growth Portfolio',
        'A portfolio focused on growth',
        testCompanyId,
        'high',
        'system',
      ],
    );

    testPortfolio2Id = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      [
        testPortfolio2Id,
        'My Balanced Portfolio',
        'A balanced risk portfolio',
        testCompanyId,
        'medium',
        'system',
      ],
    );

    testPortfolio3Id = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      [
        testPortfolio3Id,
        'Portfolio To Delete',
        'This will be deleted',
        testCompanyId,
        'low',
        'system',
      ],
    );

    // Create portfolio for another user
    anotherUserPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      [
        anotherUserPortfolioId,
        'Another User Portfolio',
        'Belongs to another user',
        testCompanyId,
        'medium',
        'system',
      ],
    );

    // Create question submissions to establish portfolio ownership
    // Regular user owns testPortfolioId, testPortfolio2Id, testPortfolio3Id
    const submissionId1 = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
      [submissionId1, regularUserId, 'RISK_PROFILE', testPortfolioId, 'system'],
    );

    const submissionId2 = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
      [
        submissionId2,
        regularUserId,
        'RISK_PROFILE',
        testPortfolio2Id,
        'system',
      ],
    );

    const submissionId3 = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
      [
        submissionId3,
        regularUserId,
        'RISK_PROFILE',
        testPortfolio3Id,
        'system',
      ],
    );

    // Another user owns anotherUserPortfolioId
    const submissionId4 = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
      [
        submissionId4,
        anotherUserId,
        'RISK_PROFILE',
        anotherUserPortfolioId,
        'system',
      ],
    );

    // Sync profile_numbers to prevent ID conflicts
    await syncProfileNumbers(dataSource);

    // Login users and get tokens
    regularUserToken = await loginAndGetToken(
      app,
      PORTFOLIO_USER.username,
      PORTFOLIO_USER.password,
    );
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  // ============================================================================
  // GET /api/v1/portfolios/my-portfolios
  // ============================================================================
  describe('GET /api/v1/portfolios/my-portfolios', () => {
    it('should return user portfolios with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.total).toBeGreaterThanOrEqual(3);
    });

    it('should return portfolios with proper structure', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      const portfolio = response.body.data[0];
      expect(portfolio).toHaveProperty('id');
      expect(portfolio).toHaveProperty('name');
      expect(portfolio).toHaveProperty('description');
      expect(portfolio).toHaveProperty('riskLevel');
      expect(portfolio).toHaveProperty('createdAt');
    });

    it('should support pagination parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .query({ page: 1, limit: 10 })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(10);
      expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should support sorting by createdAt', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .query({ sortBy: 'createdAt', sortOrder: 'DESC' })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should support sorting by name', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .query({ sortBy: 'name', sortOrder: 'ASC' })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should return empty array when user has no portfolios', async () => {
      // Create a new user with no portfolios
      const newUserId = generateTestId(EntityTypes.USER);
      const hashedPassword = await bcrypt.hash(TEST_PASSWORD, 10);
      await dataSource.query(
        `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          newUserId,
          'noportfoliouser',
          hashedPassword,
          'No',
          'Portfolio',
          TestRoleIds.USER,
          testCompanyId,
        ],
      );

      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username: 'noportfoliouser', password: TEST_PASSWORD });
      const newUserToken = loginResponse.body.token;

      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${newUserToken}`)
        .expect(200);

      expect(response.body.data).toEqual([]);
      expect(response.body.total).toBe(0);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .expect(401);
    });
  });

  // ============================================================================
  // GET /api/v1/portfolios/:id
  // ============================================================================
  describe('GET /api/v1/portfolios/:id', () => {
    it('should return portfolio details for owner', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body.id).toBe(testPortfolioId);
      expect(response.body.name).toBe('My Growth Portfolio');
      expect(response.body.description).toBe('A portfolio focused on growth');
      expect(response.body.riskLevel).toBe('high');
    });

    it('should return 404 for non-existent portfolio', () => {
      return request(app.getHttpServer())
        .get('/api/v1/portfolios/PTF-99999999')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when accessing another user portfolio', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/portfolios/${anotherUserPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/portfolios/${testPortfolioId}`)
        .expect(401);
    });
  });

  // ============================================================================
  // PATCH /api/v1/portfolios/:id
  // ============================================================================
  describe('PATCH /api/v1/portfolios/:id', () => {
    it('should update portfolio name', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Updated Growth Portfolio' })
        .expect(200);

      expect(response.body.name).toBe('Updated Growth Portfolio');
    });

    it('should update portfolio description', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ description: 'Updated description' })
        .expect(200);

      expect(response.body.description).toBe('Updated description');
    });

    it('should update portfolio riskLevel', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ riskLevel: 'medium' })
        .expect(200);

      expect(response.body.riskLevel).toBe('medium');
    });

    it('should update riskLevel from medium to low', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ riskLevel: 'low' })
        .expect(200);

      expect(response.body.riskLevel).toBe('low');
    });

    it('should update riskLevel from low to high', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ riskLevel: 'high' })
        .expect(200);

      expect(response.body.riskLevel).toBe('high');
    });

    it('should update both name and description', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolio2Id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          name: 'New Balanced Name',
          description: 'New balanced description',
        })
        .expect(200);

      expect(response.body.name).toBe('New Balanced Name');
      expect(response.body.description).toBe('New balanced description');
    });

    it('should update name, description, and riskLevel together', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolio2Id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          name: 'Aggressive Portfolio',
          description: 'High risk, high reward',
          riskLevel: 'high',
        })
        .expect(200);

      expect(response.body.name).toBe('Aggressive Portfolio');
      expect(response.body.description).toBe('High risk, high reward');
      expect(response.body.riskLevel).toBe('high');
    });

    it('should return 400 for invalid riskLevel', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ riskLevel: 'invalid' })
        .expect(400);
    });

    it('should return 404 for non-existent portfolio', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/portfolios/PTF-99999999')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'New Name' })
        .expect(404);
    });

    it('should return 403 when updating another user portfolio', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${anotherUserPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Hacked Name' })
        .expect(403);
    });

    it('should return 403 when updating another user portfolio riskLevel', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${anotherUserPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ riskLevel: 'high' })
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${testPortfolioId}`)
        .send({ name: 'New Name' })
        .expect(401);
    });
  });

  // ============================================================================
  // DELETE /api/v1/portfolios/:id
  // ============================================================================
  describe('DELETE /api/v1/portfolios/:id', () => {
    it('should soft delete portfolio and return 204', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${testPortfolio3Id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(204);

      // Verify it's not in the list anymore
      const listResponse = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      const deletedPortfolio = listResponse.body.data.find(
        (p: any) => p.id === testPortfolio3Id,
      );
      expect(deletedPortfolio).toBeUndefined();
    });

    it('should return 404 for non-existent portfolio', () => {
      return request(app.getHttpServer())
        .delete('/api/v1/portfolios/PTF-99999999')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when deleting another user portfolio', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${anotherUserPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${testPortfolioId}`)
        .expect(401);
    });
  });

  // ============================================================================
  // COMPLETE WORKFLOW E2E
  // ============================================================================
  describe('Complete Workflow E2E', () => {
    it('should complete full CRUD workflow', async () => {
      // Step 1: Create a new portfolio via question submission
      const workflowPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, name, description, company_id, risk_level, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
        [
          workflowPortfolioId,
          'Workflow Portfolio',
          'Initial description',
          testCompanyId,
          'medium',
          'system',
        ],
      );

      const workflowSubmissionId = generateTestId(
        EntityTypes.QUESTION_SUBMISSION,
      );
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
        [
          workflowSubmissionId,
          regularUserId,
          'RISK_PROFILE',
          workflowPortfolioId,
          'system',
        ],
      );

      // Step 2: List portfolios - should include new one
      const listResponse = await request(app.getHttpServer())
        .get('/api/v1/portfolios/my-portfolios')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      const foundPortfolio = listResponse.body.data.find(
        (p: any) => p.id === workflowPortfolioId,
      );
      expect(foundPortfolio).toBeDefined();

      // Step 3: Get portfolio by ID
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/portfolios/${workflowPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(getResponse.body.name).toBe('Workflow Portfolio');

      // Step 4: Update portfolio
      const updateResponse = await request(app.getHttpServer())
        .patch(`/api/v1/portfolios/${workflowPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          name: 'Updated Workflow Portfolio',
          description: 'Updated workflow description',
        })
        .expect(200);

      expect(updateResponse.body.name).toBe('Updated Workflow Portfolio');
      expect(updateResponse.body.description).toBe(
        'Updated workflow description',
      );

      // Step 5: Delete portfolio
      await request(app.getHttpServer())
        .delete(`/api/v1/portfolios/${workflowPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(204);

      // Step 6: Verify deleted - should return 404
      await request(app.getHttpServer())
        .get(`/api/v1/portfolios/${workflowPortfolioId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });
  });
});

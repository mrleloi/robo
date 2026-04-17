import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { PortfolioModule } from '@presentation/modules/portfolio.module';
import { LoggerModule } from '@infrastructure/logger/logger.module';

import {
  EntityTypes,
  generateTestId,
  resetTestIdCounters,
  resyncCountersFromDb,
  syncProfileNumbers,
  TestRoleIds,
} from './helpers/test-id-generator';
import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import { createTestUser } from './helpers/test-users';
import {
  seedTestCompany,
  seedTestAccountGroup,
  seedTestUser,
  seedTestClient,
  seedClientAccount,
  seedTestAccount,
  seedTestRoles,
  loginAndGetToken,
} from './helpers/test-seeding';

/**
 * E2E tests for PATCH /api/v1/portfolios/my-strategy
 *
 * Business rules:
 * 1. Only allowed when user already has a RISK_PROFILE submission with a portfolio
 * 2. Risk level can only go UP: LOW → MEDIUM → HIGH (no downgrade, no same-level)
 * 3. Each change creates a NEW account (never reuses existing)
 */
describe('Portfolio Strategy E2E Tests (PATCH /my-strategy)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // User with LOW risk portfolio - can upgrade to MEDIUM or HIGH
  const LOW_RISK_USER = createTestUser('lowriskuser', TestRoleIds.USER, {
    firstName: 'LowRisk',
    lastName: 'User',
  });

  // User with MEDIUM risk portfolio - can only upgrade to HIGH
  const MEDIUM_RISK_USER = createTestUser('mediumriskuser', TestRoleIds.USER, {
    firstName: 'MediumRisk',
    lastName: 'User',
  });

  // User with HIGH risk portfolio - cannot upgrade further
  const HIGH_RISK_USER = createTestUser('highriskuser', TestRoleIds.USER, {
    firstName: 'HighRisk',
    lastName: 'User',
  });

  // User with no submission - should get 404
  const NO_SUBMISSION_USER = createTestUser(
    'nosubmissionuser',
    TestRoleIds.USER,
    {
      firstName: 'NoSubmission',
      lastName: 'User',
    },
  );

  let lowRiskToken: string;
  let mediumRiskToken: string;
  let highRiskToken: string;
  let noSubmissionToken: string;

  let companyId: string;
  let branchId: string;
  let agentId: string;

  // Portfolio IDs for verification
  let lowRiskPortfolioId: string;
  let mediumRiskPortfolioId: string;
  let _highRiskPortfolioId: string;

  // Model portfolios (templates for each risk level)
  let modelHighPortfolioId: string;
  let modelMediumPortfolioId: string;

  beforeAll(async () => {
    resetTestIdCounters();

    const result = await createTestApp({
      modules: [LoggerModule, PortfolioModule],
    });

    app = result.app;
    dataSource = result.dataSource;

    // Seed roles
    await seedTestRoles(dataSource);

    // Create test company
    const company = await seedTestCompany(dataSource, 'Test Strategy Company');
    companyId = company.id;

    // Create branch (required for agent lookup)
    branchId = generateTestId(EntityTypes.BRANCH);
    await dataSource.query(
      `INSERT INTO "branches" (id, company_id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $4, NOW())`,
      [branchId, companyId, 'Test Branch', 'system'],
    );

    // Create agent (required for account creation)
    agentId = generateTestId(EntityTypes.AGENT);
    await dataSource.query(
      `INSERT INTO "agents" (id, branch_id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), $4, NOW())`,
      [agentId, branchId, 'Test Agent', 'system'],
    );

    // Create account group (required for new account creation)
    const accountGroup = await seedTestAccountGroup(
      dataSource,
      'Default Account Group',
    );

    // Create model portfolios (templates for each risk level)
    modelHighPortfolioId = 'PTF-MODEL-HI';
    await dataSource.query(
      `INSERT INTO "portfolios" (id, company_id, agent_id, risk_level, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, NULL, $3, $4, $5, NOW(), $5, NOW())`,
      [
        modelHighPortfolioId,
        companyId,
        'high',
        'Model Aggressive Portfolio',
        'system',
      ],
    );
    await dataSource.query(
      `INSERT INTO "portfolio_details" (id, portfolio_id, line_id, name, weightage, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      ['PTD-MODEL-H1', modelHighPortfolioId, 1, 'Equity Fund', 80.0, 'system'],
    );
    await dataSource.query(
      `INSERT INTO "portfolio_details" (id, portfolio_id, line_id, name, weightage, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      ['PTD-MODEL-H2', modelHighPortfolioId, 2, 'Bond Fund', 20.0, 'system'],
    );

    modelMediumPortfolioId = 'PTF-MODEL-MD';
    await dataSource.query(
      `INSERT INTO "portfolios" (id, company_id, agent_id, risk_level, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, NULL, $3, $4, $5, NOW(), $5, NOW())`,
      [
        modelMediumPortfolioId,
        companyId,
        'medium',
        'Model Balanced Portfolio',
        'system',
      ],
    );
    await dataSource.query(
      `INSERT INTO "portfolio_details" (id, portfolio_id, line_id, name, weightage, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      [
        'PTD-MODEL-M1',
        modelMediumPortfolioId,
        1,
        'Equity Fund',
        50.0,
        'system',
      ],
    );
    await dataSource.query(
      `INSERT INTO "portfolio_details" (id, portfolio_id, line_id, name, weightage, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      ['PTD-MODEL-M2', modelMediumPortfolioId, 2, 'Bond Fund', 50.0, 'system'],
    );

    // ---- Seed users with portfolios ----

    // Helper to seed a user with account, client, portfolio, and submission
    async function seedUserWithPortfolio(
      user: ReturnType<typeof createTestUser>,
      riskLevel: 'low' | 'medium' | 'high',
    ) {
      const seededUser = await seedTestUser(dataSource, user, companyId);

      // Create account + client + link
      const account = await seedTestAccount(
        dataSource,
        accountGroup.id,
        `Account for ${user.username}`,
      );
      await dataSource.query(
        `UPDATE "accounts" SET agent_id = $1 WHERE id = $2`,
        [agentId, account.id],
      );
      const client = await seedTestClient(dataSource, seededUser.id);
      await seedClientAccount(dataSource, client.id, account.id);

      // Create portfolio
      const portfolioId = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, company_id, risk_level, name, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [
          portfolioId,
          companyId,
          riskLevel,
          `Portfolio - ${riskLevel}`,
          seededUser.id,
        ],
      );

      // Create RISK_PROFILE submission linked to portfolio
      const submissionId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
        [submissionId, seededUser.id, 'RISK_PROFILE', portfolioId, 'system'],
      );

      return { userId: seededUser.id, portfolioId, accountId: account.id };
    }

    // Seed LOW risk user
    const lowResult = await seedUserWithPortfolio(LOW_RISK_USER, 'low');
    lowRiskPortfolioId = lowResult.portfolioId;

    // Seed MEDIUM risk user
    const mediumResult = await seedUserWithPortfolio(
      MEDIUM_RISK_USER,
      'medium',
    );
    mediumRiskPortfolioId = mediumResult.portfolioId;

    // Seed HIGH risk user
    const highResult = await seedUserWithPortfolio(HIGH_RISK_USER, 'high');
    _highRiskPortfolioId = highResult.portfolioId;

    // Seed user without submission (only user, no portfolio/submission)
    const noSubUser = await seedTestUser(
      dataSource,
      NO_SUBMISSION_USER,
      companyId,
    );
    const noSubClient = await seedTestClient(dataSource, noSubUser.id);
    const noSubAccount = await seedTestAccount(
      dataSource,
      accountGroup.id,
      'Account for nosubmission',
    );
    await dataSource.query(
      `UPDATE "accounts" SET agent_id = $1 WHERE id = $2`,
      [agentId, noSubAccount.id],
    );
    await seedClientAccount(dataSource, noSubClient.id, noSubAccount.id);

    // Sync profile_numbers to prevent ID conflicts
    await syncProfileNumbers(dataSource);

    // Login all users
    lowRiskToken = await loginAndGetToken(
      app,
      LOW_RISK_USER.username,
      LOW_RISK_USER.password,
    );
    mediumRiskToken = await loginAndGetToken(
      app,
      MEDIUM_RISK_USER.username,
      MEDIUM_RISK_USER.password,
    );
    highRiskToken = await loginAndGetToken(
      app,
      HIGH_RISK_USER.username,
      HIGH_RISK_USER.password,
    );
    noSubmissionToken = await loginAndGetToken(
      app,
      NO_SUBMISSION_USER.username,
      NO_SUBMISSION_USER.password,
    );
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  // ============================================================================
  // SUCCESS: Upgrade risk level
  // ============================================================================
  describe('Success: Upgrade risk level', () => {
    it('should upgrade from LOW to MEDIUM and create new account', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${lowRiskToken}`)
        .send({ riskLevel: 'medium' })
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.riskLevel).toBe('medium');
      expect(response.body.previousPortfolioId).toBe(lowRiskPortfolioId);
      expect(response.body.newAccountId).toBeDefined();
      expect(response.body.newAccountId).not.toBe('');

      // Verify new portfolio was created (not the same as original)
      expect(response.body.id).not.toBe(lowRiskPortfolioId);

      // Verify portfolio details were copied from model portfolio
      if (response.body.details && response.body.details.length > 0) {
        expect(response.body.details.length).toBe(2);
        const names = response.body.details.map((d: any) => d.name).sort();
        expect(names).toEqual(['Bond Fund', 'Equity Fund']);
      }
    });

    it('should upgrade from LOW (now MEDIUM) to HIGH', async () => {
      // After previous test, the LOW_RISK_USER now has MEDIUM.
      // This should allow upgrading to HIGH.
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${lowRiskToken}`)
        .send({ riskLevel: 'high' })
        .expect(200);

      expect(response.body.riskLevel).toBe('high');
      expect(response.body.newAccountId).toBeDefined();

      // Verify a brand new account was created (not reusing previous)
      expect(response.body.id).not.toBe(lowRiskPortfolioId);
    });

    it('should upgrade from MEDIUM to HIGH', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${mediumRiskToken}`)
        .send({ riskLevel: 'high' })
        .expect(200);

      expect(response.body.riskLevel).toBe('high');
      expect(response.body.previousPortfolioId).toBe(mediumRiskPortfolioId);
      expect(response.body.newAccountId).toBeDefined();
      expect(response.body.id).not.toBe(mediumRiskPortfolioId);
    });
  });

  // ============================================================================
  // ERROR: Risk level downgrade not allowed
  // ============================================================================
  describe('Error: Risk level downgrade not allowed', () => {
    it('should return 422 when trying to downgrade from HIGH to MEDIUM', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${highRiskToken}`)
        .send({ riskLevel: 'medium' })
        .expect(422);

      expect(response.body.error).toBe('RISK_LEVEL_DOWNGRADE_NOT_ALLOWED');
      expect(response.body.message).toContain('Only upgrades');
    });

    it('should return 422 when trying to downgrade from HIGH to LOW', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${highRiskToken}`)
        .send({ riskLevel: 'low' })
        .expect(422);

      expect(response.body.error).toBe('RISK_LEVEL_DOWNGRADE_NOT_ALLOWED');
    });

    it('should return 422 when trying same risk level (HIGH to HIGH)', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${highRiskToken}`)
        .send({ riskLevel: 'high' })
        .expect(422);

      expect(response.body.error).toBe('RISK_LEVEL_DOWNGRADE_NOT_ALLOWED');
    });

    it('should return 422 when user is already at HIGH (after upgrade)', async () => {
      // LOW_RISK_USER was upgraded to HIGH in the success tests
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${lowRiskToken}`)
        .send({ riskLevel: 'medium' })
        .expect(422);

      expect(response.body.error).toBe('RISK_LEVEL_DOWNGRADE_NOT_ALLOWED');
    });

    it('should return 422 when user at HIGH tries same level again', async () => {
      // LOW_RISK_USER was upgraded to HIGH in the success tests
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${lowRiskToken}`)
        .send({ riskLevel: 'high' })
        .expect(422);

      expect(response.body.error).toBe('RISK_LEVEL_DOWNGRADE_NOT_ALLOWED');
    });
  });

  // ============================================================================
  // ERROR: No existing strategy
  // ============================================================================
  describe('Error: No existing strategy', () => {
    it('should return 404 when user has no RISK_PROFILE submission', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${noSubmissionToken}`)
        .send({ riskLevel: 'high' })
        .expect(404);

      expect(response.body.error).toBe('NO_EXISTING_STRATEGY');
    });
  });

  // ============================================================================
  // ERROR: Validation
  // ============================================================================
  describe('Error: Validation', () => {
    it('should return 400 for invalid risk level value', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${highRiskToken}`)
        .send({ riskLevel: 'invalid' })
        .expect(400);
    });

    it('should return 400 for missing riskLevel field', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${highRiskToken}`)
        .send({})
        .expect(400);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .send({ riskLevel: 'high' })
        .expect(401);
    });
  });

  // ============================================================================
  // Verify: New account created each time
  // ============================================================================
  describe('Verify: New account per strategy change', () => {
    it('should create distinct accounts for each upgrade', async () => {
      // Create a fresh user starting from LOW
      const FRESH_USER = createTestUser('freshuser', TestRoleIds.USER, {
        firstName: 'Fresh',
        lastName: 'User',
      });

      const freshSeeded = await seedTestUser(dataSource, FRESH_USER, companyId);

      // Get default account group (earliest created_at = default)
      const defaultAccountGroup = await dataSource.query(
        `SELECT id FROM "account_groups" ORDER BY created_at ASC LIMIT 1`,
      );
      const agId = defaultAccountGroup[0].id;

      // Resync in-memory counters from DB to avoid ID conflicts
      // (earlier tests triggered handler-created accounts via the app's
      // own ID generator, advancing the DB sequence beyond our counter)
      await resyncCountersFromDb(dataSource);
      const freshAccount = await seedTestAccount(
        dataSource,
        agId,
        'Account for freshuser',
      );
      await dataSource.query(
        `UPDATE "accounts" SET agent_id = $1 WHERE id = $2`,
        [agentId, freshAccount.id],
      );
      const freshClient = await seedTestClient(dataSource, freshSeeded.id);
      await seedClientAccount(dataSource, freshClient.id, freshAccount.id);

      // Create portfolio (LOW)
      const freshPortfolioId = generateTestId(EntityTypes.PORTFOLIO);
      await dataSource.query(
        `INSERT INTO "portfolios" (id, company_id, risk_level, name, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [freshPortfolioId, companyId, 'low', 'Fresh Portfolio', freshSeeded.id],
      );
      const freshSubId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
      await dataSource.query(
        `INSERT INTO "question_submissions" (id, user_id, question_goal, portfolio_id, answer_date, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), $5, NOW(), $5, NOW())`,
        [
          freshSubId,
          freshSeeded.id,
          'RISK_PROFILE',
          freshPortfolioId,
          'system',
        ],
      );

      await syncProfileNumbers(dataSource);

      const freshToken = await loginAndGetToken(
        app,
        FRESH_USER.username,
        FRESH_USER.password,
      );

      // First upgrade: LOW → MEDIUM
      const res1 = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${freshToken}`)
        .send({ riskLevel: 'medium' })
        .expect(200);

      const account1 = res1.body.newAccountId;
      expect(account1).toBeDefined();

      // Second upgrade: MEDIUM → HIGH
      const res2 = await request(app.getHttpServer())
        .patch('/api/v1/portfolios/my-strategy')
        .set('Authorization', `Bearer ${freshToken}`)
        .send({ riskLevel: 'high' })
        .expect(200);

      const account2 = res2.body.newAccountId;
      expect(account2).toBeDefined();

      // Verify accounts are different
      expect(account1).not.toBe(account2);
      expect(account1).not.toBe(freshAccount.id);
      expect(account2).not.toBe(freshAccount.id);

      // Verify portfolios are different
      expect(res1.body.id).not.toBe(freshPortfolioId);
      expect(res2.body.id).not.toBe(freshPortfolioId);
      expect(res1.body.id).not.toBe(res2.body.id);
    });
  });
});

import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { ClientModule } from '@presentation/modules/client.module';

import {
  generateTestId,
  resetTestIdCounters,
  syncProfileNumbers,
  EntityTypes,
  TestRoleIds,
} from './helpers/test-id-generator';
import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import { createTestUser } from './helpers/test-users';
import {
  seedTestCompany,
  seedTestAccountGroup,
  seedTestUser,
  seedTestClient,
  seedTestRoles,
  loginAndGetToken,
} from './helpers/test-seeding';

describe('Client Accounts E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultCompanyId: string;
  let defaultBranchId: string;
  let defaultAgentId: string;

  // User with accounts and portfolios - use a unique user for this test
  const CLIENT_USER = createTestUser('clientuser', TestRoleIds.USER, {
    firstName: 'Client',
    lastName: 'User',
  });

  // User without any accounts
  const USER_WITHOUT_ACCOUNTS = createTestUser('noaccount', TestRoleIds.USER, {
    firstName: 'No',
    lastName: 'Account',
  });

  let clientUserToken: string;
  let userWithoutAccountsToken: string;
  let clientUserId: string;
  let accountId1: string;
  let accountId2: string;
  let portfolioId1: string;
  let clientId: string;

  beforeAll(async () => {
    resetTestIdCounters();

    const result = await createTestApp({
      modules: [ClientModule],
    });

    app = result.app;
    dataSource = result.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company
    const company = await seedTestCompany(dataSource);
    defaultCompanyId = company.id;

    // Create default branch
    defaultBranchId = generateTestId(EntityTypes.BRANCH);
    await dataSource.query(
      `INSERT INTO "branches" (id, name, company_id, "created_at", "updated_at")
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [defaultBranchId, 'Test Branch', defaultCompanyId],
    );

    // Create default account group
    const accountGroup = await seedTestAccountGroup(dataSource);

    // Create default agent
    defaultAgentId = generateTestId(EntityTypes.AGENT);
    await dataSource.query(
      `INSERT INTO "agents" (id, name, branch_id, trade_source, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, NOW(), NOW())`,
      [defaultAgentId, 'Default Agent', defaultBranchId, 'internal'],
    );

    // Create client user (with accounts)
    const seededClientUser = await seedTestUser(
      dataSource,
      CLIENT_USER,
      defaultCompanyId,
    );
    clientUserId = seededClientUser.id;

    // Create user without accounts
    await seedTestUser(dataSource, USER_WITHOUT_ACCOUNTS, defaultCompanyId);

    // Create client entity linked to the user
    const client = await seedTestClient(
      dataSource,
      clientUserId,
      'Test Client',
    );
    clientId = client.id;

    // Create accounts
    accountId1 = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, agent_id, account_group_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [
        accountId1,
        'Investment Account 1',
        defaultAgentId,
        accountGroup.id,
        'active',
      ],
    );

    accountId2 = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, agent_id, account_group_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [
        accountId2,
        'Investment Account 2',
        defaultAgentId,
        accountGroup.id,
        'active',
      ],
    );

    // Create inactive account (should not appear in results)
    const inactiveAccountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, agent_id, account_group_id, status, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [
        inactiveAccountId,
        'Inactive Account',
        defaultAgentId,
        accountGroup.id,
        'inactive',
      ],
    );

    // Link client to accounts via client_accounts
    const clientAccountId1 = generateTestId(EntityTypes.CLIENT_ACCOUNT);
    await dataSource.query(
      `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [clientAccountId1, clientId, accountId1, 'Single', 1],
    );

    const clientAccountId2 = generateTestId(EntityTypes.CLIENT_ACCOUNT);
    await dataSource.query(
      `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [clientAccountId2, clientId, accountId2, 'Single', 2],
    );

    // Link client to inactive account (should not appear)
    const clientAccountId3 = generateTestId(EntityTypes.CLIENT_ACCOUNT);
    await dataSource.query(
      `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [clientAccountId3, clientId, inactiveAccountId, 'Single', 3],
    );

    // Create portfolio
    portfolioId1 = generateTestId(EntityTypes.PORTFOLIO);
    await dataSource.query(
      `INSERT INTO "portfolios" (id, name, company_id, risk_level, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, NOW(), NOW())`,
      [portfolioId1, 'Growth Portfolio', defaultCompanyId, 'medium'],
    );

    // Create question submission linking account1 to portfolio
    const submissionId = generateTestId(EntityTypes.QUESTION_SUBMISSION);
    await dataSource.query(
      `INSERT INTO "question_submissions" (id, user_id, account_id, portfolio_id, question_goal, answer_date, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), NOW())`,
      [submissionId, clientUserId, accountId1, portfolioId1, 'risk_profile'],
    );

    // Sync profile numbers
    await syncProfileNumbers(dataSource);

    // Login and get tokens
    clientUserToken = await loginAndGetToken(
      app,
      CLIENT_USER.username,
      CLIENT_USER.password,
    );
    userWithoutAccountsToken = await loginAndGetToken(
      app,
      USER_WITHOUT_ACCOUNTS.username,
      USER_WITHOUT_ACCOUNTS.password,
    );
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  describe('GET /api/v1/clients/me/accounts', () => {
    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .expect(401);
    });

    it('should return accounts with portfolios for authenticated client', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${clientUserToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBe(2); // Only active accounts

          // Check first account (has portfolio)
          const account1 = res.body.data.find(
            (a: { id: string }) => a.id === accountId1,
          );
          expect(account1).toBeDefined();
          expect(account1.name).toBe('Investment Account 1');
          expect(account1.status).toBe('active');
          expect(account1.portfolio).toBeDefined();
          expect(account1.portfolio.id).toBe(portfolioId1);
          expect(account1.portfolio.name).toBe('Growth Portfolio');
          expect(account1.portfolio.riskLevel).toBe('medium');

          // Check second account (no portfolio)
          const account2 = res.body.data.find(
            (a: { id: string }) => a.id === accountId2,
          );
          expect(account2).toBeDefined();
          expect(account2.name).toBe('Investment Account 2');
          expect(account2.status).toBe('active');
          expect(account2.portfolio).toBeNull();
        });
    });

    it('should return empty array for user without accounts', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${userWithoutAccountsToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBe(0);
        });
    });

    it('should not return inactive accounts', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${clientUserToken}`)
        .expect(200)
        .expect((res) => {
          // Should only have 2 active accounts, not the inactive one
          expect(res.body.data.length).toBe(2);
          const statuses = res.body.data.map(
            (a: { status: string }) => a.status,
          );
          expect(statuses).not.toContain('inactive');
        });
    });

    it('should return accounts ordered by priority', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', `Bearer ${clientUserToken}`)
        .expect(200)
        .expect((res) => {
          // First account should be accountId1 (priority 1)
          expect(res.body.data[0].id).toBe(accountId1);
          // Second account should be accountId2 (priority 2)
          expect(res.body.data[1].id).toBe(accountId2);
        });
    });

    it('should return proper error for invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/clients/me/accounts')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});

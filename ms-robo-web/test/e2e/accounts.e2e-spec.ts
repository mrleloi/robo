import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AccountModule } from '@presentation/modules/account.module';

import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import {
  ACCOUNT_USER,
  ANOTHER_USER,
  TestUserDefinition,
} from './helpers/test-users';
import {
  seedTestCompany,
  seedTestAccountGroup,
  seedTestAccount,
  seedTestUser,
  seedTestClient,
  seedClientAccount,
  loginAndGetToken,
  seedTestRoles,
  syncProfileNumbers,
} from './helpers/test-seeding';
import { resetTestIdCounters } from './helpers/test-id-generator';

describe('Accounts E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Use shared user definitions
  const REGULAR_USER: TestUserDefinition = ACCOUNT_USER;

  let regularUserToken: string;
  let anotherUserToken: string;

  // Test data IDs
  let testAccountGroupId: string;
  let testAccountId: string;
  let testAccount2Id: string;
  let anotherUserAccountId: string;
  let testClientId: string;

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    // Create test application with AccountModule
    const testApp = await createTestApp({
      modules: [AccountModule],
    });
    app = testApp.app;
    dataSource = testApp.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company first (required for users)
    const company = await seedTestCompany(dataSource, 'Test Account Company');

    // Create test account group (required for accounts)
    const accountGroup = await seedTestAccountGroup(
      dataSource,
      'Test Account Group',
      {
        category: 'Cash',
        tradeSource: 'INTERNAL',
      },
    );
    testAccountGroupId = accountGroup.id;

    // Create test users
    const regularUser = await seedTestUser(
      dataSource,
      REGULAR_USER,
      company.id,
    );
    const anotherUser = await seedTestUser(
      dataSource,
      ANOTHER_USER,
      company.id,
    );

    // Create clients for users (required for account ownership)
    const testClient = await seedTestClient(
      dataSource,
      regularUser.id,
      'Test Client',
    );
    testClientId = testClient.id;

    const anotherClient = await seedTestClient(
      dataSource,
      anotherUser.id,
      'Another Client',
    );

    // Create test accounts for regular user
    const account1 = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      'My Investment Account',
      {
        shortName: 'Investment',
      },
    );
    testAccountId = account1.id;

    const account2 = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      'My Savings Account',
      {
        shortName: 'Savings',
      },
    );
    testAccount2Id = account2.id;

    // Create account for another user
    const anotherAccount = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      'Another User Account',
      {
        shortName: 'Another',
      },
    );
    anotherUserAccountId = anotherAccount.id;

    // Create client_accounts to establish ownership (many-to-many)
    // Regular user owns testAccountId and testAccount2Id
    await seedClientAccount(dataSource, testClientId, testAccountId, {
      priority: 1,
    });
    await seedClientAccount(dataSource, testClientId, testAccount2Id, {
      priority: 2,
    });

    // Another user owns anotherUserAccountId
    await seedClientAccount(
      dataSource,
      anotherClient.id,
      anotherUserAccountId,
      { priority: 1 },
    );

    // Login users and get tokens
    regularUserToken = await loginAndGetToken(
      app,
      REGULAR_USER.username,
      REGULAR_USER.password,
    );
    anotherUserToken = await loginAndGetToken(
      app,
      ANOTHER_USER.username,
      ANOTHER_USER.password,
    );

    // Sync profile_numbers to prevent ID conflicts
    await syncProfileNumbers(dataSource);
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  // ============================================================================
  // PATCH /api/v1/accounts/:id
  // ============================================================================
  describe('PATCH /api/v1/accounts/:id', () => {
    it('should update account name for owner', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Updated Investment Account' })
        .expect(200);

      expect(response.body.id).toBe(testAccountId);
      expect(response.body.name).toBe('Updated Investment Account');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('createdAt');
    });

    it('should update account name to a different value', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'My Renamed Account' })
        .expect(200);

      expect(response.body.name).toBe('My Renamed Account');
    });

    it('should update account name on second account', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccount2Id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Renamed Savings Account' })
        .expect(200);

      expect(response.body.id).toBe(testAccount2Id);
      expect(response.body.name).toBe('Renamed Savings Account');
    });

    it('should allow setting name to null', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccount2Id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: null })
        .expect(200);

      expect(response.body.name).toBeNull();
    });

    it('should return 404 for non-existent account', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/accounts/ACC-99999999')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'New Name' })
        .expect(404);
    });

    it('should return 403 when updating another user account', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${anotherUserAccountId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Hacked Name' })
        .expect(403);
    });

    it('should return 403 when another user tries to update my account', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({ name: 'Hacked Name' })
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .send({ name: 'New Name' })
        .expect(401);
    });

    it('should return 400 for name exceeding max length', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'A'.repeat(256) }) // Max is 255
        .expect(400);
    });

    it('should return 400 for non-whitelisted properties', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Valid Name', invalidField: 'should fail' })
        .expect(400);
    });
  });

  // ============================================================================
  // Token Errors
  // ============================================================================
  describe('Token Errors', () => {
    it('should return 401 for invalid token', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set('Authorization', 'Bearer invalid-token')
        .send({ name: 'New Name' })
        .expect(401);
    });

    it('should return 401 for expired/malformed token', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .set(
          'Authorization',
          'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        )
        .send({ name: 'New Name' })
        .expect(401);
    });

    it('should return 401 for missing Authorization header', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/accounts/${testAccountId}`)
        .send({ name: 'New Name' })
        .expect(401);
    });
  });

  // ============================================================================
  // Complete Workflow E2E
  // ============================================================================
  describe('Complete Account Update Workflow', () => {
    it('should complete full update workflow', async () => {
      // Create a new account for this workflow test
      const workflowAccount = await seedTestAccount(
        dataSource,
        testAccountGroupId,
        'Workflow Test Account',
        { shortName: 'Workflow' },
      );

      // Link to regular user via client_accounts
      await seedClientAccount(dataSource, testClientId, workflowAccount.id, {
        priority: 3,
      });

      // Step 1: Update name
      const updateResponse = await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${workflowAccount.id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Updated Workflow Account' })
        .expect(200);

      expect(updateResponse.body.name).toBe('Updated Workflow Account');

      // Step 2: Update name again
      const secondUpdateResponse = await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${workflowAccount.id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ name: 'Final Workflow Name' })
        .expect(200);

      expect(secondUpdateResponse.body.name).toBe('Final Workflow Name');

      // Step 3: Verify another user cannot update
      await request(app.getHttpServer())
        .patch(`/api/v1/accounts/${workflowAccount.id}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({ name: 'Hacked' })
        .expect(403);
    });
  });
});

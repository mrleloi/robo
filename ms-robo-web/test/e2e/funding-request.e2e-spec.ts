import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { FundingRequestModule } from '@presentation/modules/funding-request.module';
import { LoggerModule } from '@infrastructure/logger/logger.module';
import { StorageModule } from '@infrastructure/external/storage/storage.module';
import { AccountRequestStatus } from '@persistence/entities/enums';

import { createTestApp, closeTestApp } from './helpers/test-app.factory';
import {
  ADMIN_USER,
  BACK_OFFICE_USER,
  REGULAR_USER,
  ANOTHER_USER,
} from './helpers/test-users';
import {
  seedTestCompany,
  seedTestAccountGroup,
  seedTestAccount,
  seedTestUsers,
  loginUsers,
  seedTestRoles,
  syncProfileNumbers,
} from './helpers/test-seeding';
import { resetTestIdCounters } from './helpers/test-id-generator';

describe('Funding Request E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  let adminToken: string;
  let backOfficeToken: string;
  let regularUserToken: string;
  let _anotherUserToken: string;

  // Test account and related IDs
  let testAccountId: string;
  let testAccountGroupId: string;

  // Helper to create a unique test account
  const createTestAccount = async (suffix: string): Promise<string> => {
    const account = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      `Test Account ${suffix}`,
    );
    return account.id;
  };

  // PDF magic number buffer for testing (minimal valid PDF structure)
  const pdfMagicBuffer = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF',
  );

  // Helper to create a funding request via API
  const createFundingRequest = async (
    token: string,
    accountId: string,
    amount: number = 10000,
    currency: string = 'SGD',
  ) => {
    return request(app.getHttpServer())
      .post('/api/v1/funding-requests')
      .set('Authorization', `Bearer ${token}`)
      .field('accountId', accountId)
      .field('amount', amount.toString())
      .field('currency', currency)
      .attach('proofOfTransfer', pdfMagicBuffer, {
        filename: 'proof.pdf',
        contentType: 'application/pdf',
      });
  };

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    // Create test application with required modules
    const testApp = await createTestApp({
      modules: [LoggerModule, StorageModule, FundingRequestModule],
    });
    app = testApp.app;
    dataSource = testApp.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company FIRST (required for users)
    const company = await seedTestCompany(dataSource, 'Test Company');

    // Create test account group SECOND (required for accounts)
    const accountGroup = await seedTestAccountGroup(
      dataSource,
      'Test Account Group',
    );
    testAccountGroupId = accountGroup.id;

    // Create test users with hashed passwords
    const users = [ADMIN_USER, BACK_OFFICE_USER, REGULAR_USER, ANOTHER_USER];
    await seedTestUsers(dataSource, users, company.id);

    // Create test account
    const account = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      'Test Account',
    );
    testAccountId = account.id;

    // Login all users and get tokens
    const tokens = await loginUsers(app, users);
    adminToken = tokens.get(ADMIN_USER.username)!;
    backOfficeToken = tokens.get(BACK_OFFICE_USER.username)!;
    regularUserToken = tokens.get(REGULAR_USER.username)!;
    _anotherUserToken = tokens.get(ANOTHER_USER.username)!;

    // Sync profile_numbers to prevent ID conflicts with server-generated IDs
    await syncProfileNumbers(dataSource);
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  // Reset mock before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================================
  // CREATE FUNDING REQUEST TESTS
  // ============================================================================
  describe('Create Funding Request', () => {
    describe('POST /api/v1/funding-requests', () => {
      it('should create funding request successfully with valid data and file', async () => {
        const createAccountId = await createTestAccount('CREATE1');

        const response = await createFundingRequest(
          regularUserToken,
          createAccountId,
          10000,
          'SGD',
        );

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body.status).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
        expect(response.body.message).toContain('successfully');
      });

      it('should return 400 for missing accountId', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .field('amount', '10000')
          .field('currency', 'SGD')
          .attach('proofOfTransfer', pdfMagicBuffer, {
            filename: 'proof.pdf',
            contentType: 'application/pdf',
          })
          .expect(400);
      });

      it('should return 400 for missing amount', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .field('accountId', testAccountId)
          .field('currency', 'SGD')
          .attach('proofOfTransfer', pdfMagicBuffer, {
            filename: 'proof.pdf',
            contentType: 'application/pdf',
          })
          .expect(400);
      });

      it('should return 400 for negative amount', async () => {
        const createAccountId = await createTestAccount('NEGAMT');

        return request(app.getHttpServer())
          .post('/api/v1/funding-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .field('accountId', createAccountId)
          .field('amount', '-100')
          .field('currency', 'SGD')
          .attach('proofOfTransfer', pdfMagicBuffer, {
            filename: 'proof.pdf',
            contentType: 'application/pdf',
          })
          .expect(400);
      });

      it('should return 400 for missing file attachment', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .field('accountId', testAccountId)
          .field('amount', '10000')
          .field('currency', 'SGD')
          .expect(400);
      });

      it('should return 400 for invalid file type', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .field('accountId', testAccountId)
          .field('amount', '10000')
          .field('currency', 'SGD')
          .attach('proofOfTransfer', pdfMagicBuffer, {
            filename: 'malware.exe',
            contentType: 'application/x-msdownload',
          })
          .expect(400);
      });

      it('should return 401 without authentication', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests')
          .field('accountId', testAccountId)
          .field('amount', '10000')
          .field('currency', 'SGD')
          .attach('proofOfTransfer', pdfMagicBuffer, {
            filename: 'proof.pdf',
            contentType: 'application/pdf',
          })
          .expect(401);
      });

      it('should set status to PENDING_APPROVAL immediately', async () => {
        const createAccountId = await createTestAccount('PENDING1');

        const response = await createFundingRequest(
          regularUserToken,
          createAccountId,
        );

        expect(response.status).toBe(201);
        expect(response.body.status).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
      });

      it('should support different currencies', async () => {
        const createAccountId = await createTestAccount('USD1');

        const response = await createFundingRequest(
          regularUserToken,
          createAccountId,
          5000,
          'USD',
        );

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
      });
    });
  });

  // ============================================================================
  // LIST FUNDING REQUESTS TESTS
  // ============================================================================
  describe('List Funding Requests', () => {
    let listTestAccountId: string;

    beforeAll(async () => {
      // Create account and requests for list tests
      listTestAccountId = await createTestAccount('LIST');

      // Create some requests for listing
      await createFundingRequest(regularUserToken, listTestAccountId, 1000);
      await createFundingRequest(regularUserToken, listTestAccountId, 2000);
    });

    describe('GET /api/v1/funding-requests', () => {
      it('should list funding requests for authenticated user', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('total');
        expect(response.body).toHaveProperty('page');
        expect(response.body).toHaveProperty('limit');
        expect(response.body).toHaveProperty('totalPages');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should support pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests')
          .query({ page: 1, limit: 5 })
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(5);
        expect(response.body.data.length).toBeLessThanOrEqual(5);
      });

      it('should filter by status', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests')
          .query({ status: AccountRequestStatus.PENDING_APPROVAL })
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        response.body.data.forEach((req: any) => {
          expect(req.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
        });
      });

      it('should filter by accountId', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests')
          .query({ accountId: listTestAccountId })
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        response.body.data.forEach((req: any) => {
          expect(req.accountId).toBe(listTestAccountId);
        });
      });

      it('should return 401 without authentication', () => {
        return request(app.getHttpServer())
          .get('/api/v1/funding-requests')
          .expect(401);
      });
    });
  });

  // ============================================================================
  // GET PENDING APPROVALS TESTS
  // ============================================================================
  describe('Get Pending Approvals', () => {
    beforeAll(async () => {
      // Create a pending request for testing
      const pendingAccountId = await createTestAccount('PENDING_APPR');
      await createFundingRequest(regularUserToken, pendingAccountId);
    });

    describe('GET /api/v1/funding-requests/pending-approvals', () => {
      it('should list pending approvals for admin', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests/pending-approvals')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);

        // All returned requests should be pending approval
        response.body.data.forEach((req: any) => {
          expect(req.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
        });
      });

      it('should list pending approvals for back office user', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests/pending-approvals')
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
      });

      it('should return 403 for regular user', () => {
        return request(app.getHttpServer())
          .get('/api/v1/funding-requests/pending-approvals')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should support pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/funding-requests/pending-approvals')
          .query({ page: 1, limit: 5 })
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(5);
      });
    });
  });

  // ============================================================================
  // GET FUNDING REQUEST DETAILS TESTS
  // ============================================================================
  describe('Get Funding Request Details', () => {
    let detailsRequestId: string;
    let detailsAccountId: string;

    beforeAll(async () => {
      detailsAccountId = await createTestAccount('DETAILS');
      const response = await createFundingRequest(
        regularUserToken,
        detailsAccountId,
        15000,
        'SGD',
      );
      detailsRequestId = response.body.id;
    });

    describe('GET /api/v1/funding-requests/:id', () => {
      it('should get funding request by ID', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${detailsRequestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body.id).toBe(detailsRequestId);
        expect(response.body.amount).toBe('15000');
        expect(response.body.currency).toBe('SGD');
        expect(response.body.status).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
        expect(response.body).toHaveProperty('statusDisplayName');
      });

      it('should return 422 for non-existent request', () => {
        return request(app.getHttpServer())
          .get('/api/v1/funding-requests/REQ-99999999')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(422);
      });

      it('should return 401 without authentication', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${detailsRequestId}`)
          .expect(401);
      });

      it('should include attachment details', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${detailsRequestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('attachment');
        expect(response.body.attachment).toHaveProperty('attachmentName');
      });
    });
  });

  // ============================================================================
  // GET ATTACHMENT URL TESTS
  // ============================================================================
  describe('Get Attachment URL', () => {
    let attachmentRequestId: string;

    beforeAll(async () => {
      const attachmentAccountId = await createTestAccount('ATTACH');
      const response = await createFundingRequest(
        regularUserToken,
        attachmentAccountId,
      );
      attachmentRequestId = response.body.id;
    });

    describe('GET /api/v1/funding-requests/:id/attachment', () => {
      it('should return presigned URL for attachment', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${attachmentRequestId}/attachment`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('url');
        expect(response.body).toHaveProperty('expiresIn');
        expect(response.body.expiresIn).toBe(3600);
        expect(response.body.url).toContain('http');
      });

      it('should return 422 for non-existent request', () => {
        return request(app.getHttpServer())
          .get('/api/v1/funding-requests/REQ-99999999/attachment')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(422);
      });

      it('should return 401 without authentication', () => {
        return request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${attachmentRequestId}/attachment`)
          .expect(401);
      });
    });
  });

  // ============================================================================
  // APPROVE FUNDING REQUEST TESTS
  // ============================================================================
  describe('Approve Funding Request', () => {
    let testCounter = 0;

    const createPendingRequest = async () => {
      testCounter++;
      const accountId = await createTestAccount(`APPR${testCounter}`);
      const response = await createFundingRequest(regularUserToken, accountId);
      return response.body.id;
    };

    describe('POST /api/v1/funding-requests/:id/approve', () => {
      it('should allow admin to approve pending request', async () => {
        const requestId = await createPendingRequest();

        const response = await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.previousStatus).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
        expect(response.body.currentStatus).toBe(
          AccountRequestStatus.COMPLETED,
        );
        expect(response.body.message).toContain('successfully');
      });

      it('should allow back office user to approve pending request', async () => {
        const requestId = await createPendingRequest();

        const response = await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .expect(200);

        expect(response.body.currentStatus).toBe(
          AccountRequestStatus.COMPLETED,
        );
      });

      it('should return 403 for regular user trying to approve', async () => {
        const requestId = await createPendingRequest();

        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(403);
      });

      it('should return 422 for non-existent request', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests/REQ-99999999/approve')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(422);
      });

      it('should return 422 for already completed request', async () => {
        const requestId = await createPendingRequest();

        // First approve
        await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        // Try to approve again
        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(422);
      });

      it('should return 401 without authentication', async () => {
        const requestId = await createPendingRequest();

        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .expect(401);
      });
    });
  });

  // ============================================================================
  // REJECT FUNDING REQUEST TESTS
  // ============================================================================
  describe('Reject Funding Request', () => {
    let testCounter = 0;

    const createPendingRequest = async () => {
      testCounter++;
      const accountId = await createTestAccount(`REJ${testCounter}`);
      const response = await createFundingRequest(regularUserToken, accountId);
      return response.body.id;
    };

    describe('POST /api/v1/funding-requests/:id/reject', () => {
      it('should allow admin to reject pending request with reason', async () => {
        const requestId = await createPendingRequest();

        const response = await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason: 'Invalid proof of transfer document' })
          .expect(200);

        expect(response.body.previousStatus).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );
        expect(response.body.currentStatus).toBe(AccountRequestStatus.REJECTED);
      });

      it('should allow back office user to reject pending request', async () => {
        const requestId = await createPendingRequest();

        const response = await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${backOfficeToken}`)
          .send({ rejectionReason: 'Document not readable' })
          .expect(200);

        expect(response.body.currentStatus).toBe(AccountRequestStatus.REJECTED);
      });

      it('should return 400 when rejection reason is missing', async () => {
        const requestId = await createPendingRequest();

        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({})
          .expect(400);
      });

      it('should return 403 for regular user trying to reject', async () => {
        const requestId = await createPendingRequest();

        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({ rejectionReason: 'Not authorized' })
          .expect(403);
      });

      it('should return 422 for non-existent request', () => {
        return request(app.getHttpServer())
          .post('/api/v1/funding-requests/REQ-99999999/reject')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason: 'Test reason' })
          .expect(422);
      });

      it('should return 422 for already rejected request', async () => {
        const requestId = await createPendingRequest();

        // First reject
        await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason: 'First rejection' })
          .expect(200);

        // Try to reject again
        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason: 'Second rejection' })
          .expect(422);
      });

      it('should return 401 without authentication', async () => {
        const requestId = await createPendingRequest();

        return request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .send({ rejectionReason: 'Test reason' })
          .expect(401);
      });

      it('should store rejection reason', async () => {
        const requestId = await createPendingRequest();
        const rejectionReason = 'Amount does not match transfer receipt';

        await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason })
          .expect(200);

        // Verify rejection reason is stored
        const getResponse = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${requestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(getResponse.body.rejectionReason).toBe(rejectionReason);
      });
    });
  });

  // ============================================================================
  // COMPLETE WORKFLOW E2E TESTS
  // ============================================================================
  describe('Complete Workflow E2E', () => {
    describe('Approval Workflow', () => {
      it('should complete full funding approval workflow: create -> approve', async () => {
        // Step 1: Create funding request
        const workflowAccountId = await createTestAccount('WKFL_APPR');
        const createResponse = await createFundingRequest(
          regularUserToken,
          workflowAccountId,
          25000,
          'SGD',
        );

        expect(createResponse.status).toBe(201);
        const requestId = createResponse.body.id;
        expect(createResponse.body.status).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );

        // Step 2: Verify status is PENDING_APPROVAL
        const pendingResponse = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${requestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(pendingResponse.body.status).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );

        // Step 3: Admin approves request
        const approveResponse = await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(approveResponse.body.currentStatus).toBe(
          AccountRequestStatus.COMPLETED,
        );

        // Step 4: Verify final state
        const finalResponse = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${requestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(finalResponse.body.status).toBe(AccountRequestStatus.COMPLETED);
        expect(finalResponse.body.approvedAt).toBeDefined();
        expect(finalResponse.body.processedAt).toBeDefined();
      });
    });

    describe('Rejection Workflow', () => {
      it('should complete full funding rejection workflow: create -> reject', async () => {
        // Step 1: Create funding request
        const workflowAccountId = await createTestAccount('WKFL_REJ');
        const createResponse = await createFundingRequest(
          regularUserToken,
          workflowAccountId,
          100000, // Large amount
          'SGD',
        );

        expect(createResponse.status).toBe(201);
        const requestId = createResponse.body.id;

        // Step 2: Verify status is PENDING_APPROVAL
        const pendingResponse = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${requestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(pendingResponse.body.status).toBe(
          AccountRequestStatus.PENDING_APPROVAL,
        );

        // Step 3: Admin rejects request
        const rejectionReason = 'Amount exceeds daily funding limit';
        const rejectResponse = await request(app.getHttpServer())
          .post(`/api/v1/funding-requests/${requestId}/reject`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ rejectionReason })
          .expect(200);

        expect(rejectResponse.body.currentStatus).toBe(
          AccountRequestStatus.REJECTED,
        );

        // Step 4: Verify final state
        const finalResponse = await request(app.getHttpServer())
          .get(`/api/v1/funding-requests/${requestId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .expect(200);

        expect(finalResponse.body.status).toBe(AccountRequestStatus.REJECTED);
        expect(finalResponse.body.rejectionReason).toBe(rejectionReason);
      });
    });
  });
});

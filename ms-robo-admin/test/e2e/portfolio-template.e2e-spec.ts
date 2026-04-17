import { INestApplication } from '@nestjs/common';
import { TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { PortfolioTemplateModule } from '@presentation/modules/portfolio-template.module';
import { PortfolioRequestModule } from '@presentation/modules/portfolio-request.module';

import {
  resetTestIdCounters,
  syncProfileNumbers,
  seedTestRoles,
  TestRoleIds,
} from './helpers/test-id-generator';
import {
  configureApp,
  cleanupE2E,
  loginAndGetToken,
  createTestCompany,
  createTestUsers,
  addPermissionsToRole,
  createStandardTestUsers,
} from './helpers/e2e-setup';
import { createTestModuleBuilder } from './helpers/e2e-module-factory';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

describe('Portfolio Template E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Standard test users using helper
  const testUsers = createStandardTestUsers('template', {
    admin: E2E_PASSWORDS.ADMIN,
    backoffice: E2E_PASSWORDS.BACKOFFICE,
    regular: E2E_PASSWORDS.REGULAR,
  });

  let adminToken: string;
  let backofficeToken: string;
  let regularUserToken: string;

  let testCompanyId: string;

  // Test template data
  const validTemplateData = {
    name: 'Test Aggressive Portfolio',
    description: 'High-risk portfolio for testing',
    riskLevel: 'high',
    details: [
      {
        lineId: 1,
        name: 'US Equities',
        assetClass: 'Equities',
        market: 'US',
        weightage: 60,
      },
      {
        lineId: 2,
        name: 'Fixed Income',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 30,
      },
      {
        lineId: 3,
        name: 'Cash',
        assetClass: 'Cash',
        market: 'SGD',
        weightage: 10,
      },
    ],
  };

  // Template permissions to add to back office role
  const templatePermissions = [
    {
      code: 'portfolio-templates:read',
      resource: 'portfolio-templates',
      action: 'read',
    },
    {
      code: 'portfolio-templates:create',
      resource: 'portfolio-templates',
      action: 'create',
    },
    {
      code: 'portfolio-templates:update',
      resource: 'portfolio-templates',
      action: 'update',
    },
    {
      code: 'portfolio-templates:delete',
      resource: 'portfolio-templates',
      action: 'delete',
    },
    {
      code: 'portfolio-templates:manage',
      resource: 'portfolio-templates',
      action: 'manage',
    },
  ];

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    const moduleFixture: TestingModule = await createTestModuleBuilder({
      featureModules: [PortfolioRequestModule, PortfolioTemplateModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Use helper to configure app
    configureApp(app);

    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);

    // Seed roles first
    await seedTestRoles(dataSource);

    // Add template permissions to back office role using helper
    await addPermissionsToRole(
      dataSource,
      TestRoleIds.BACK_OFFICE_USER,
      templatePermissions,
      200, // Start from 200 to avoid conflicts
    );

    // Create test company using helper
    testCompanyId = await createTestCompany(
      dataSource,
      'Test Template Company',
    );

    // Create test users using helper
    await createTestUsers(
      dataSource,
      [testUsers.admin, testUsers.backoffice, testUsers.regular],
      testCompanyId,
    );

    // Sync profile numbers
    await syncProfileNumbers(dataSource);

    // Get tokens for all users using helper
    adminToken = await loginAndGetToken(
      app,
      testUsers.admin.username,
      testUsers.admin.password,
    );
    backofficeToken = await loginAndGetToken(
      app,
      testUsers.backoffice.username,
      testUsers.backoffice.password,
    );
    regularUserToken = await loginAndGetToken(
      app,
      testUsers.regular.username,
      testUsers.regular.password,
    );
  });

  afterAll(async () => {
    await cleanupE2E(app, dataSource);
  });

  describe('POST /api/v1/portfolio-templates', () => {
    it('should create template with valid data as admin', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validTemplateData, companyId: testCompanyId })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(validTemplateData.name);
      expect(response.body.riskLevel).toBe(validTemplateData.riskLevel);
      expect(response.body.details).toHaveLength(3);
      // Check weightage is converted to percentage
      expect(response.body.details[0].weightage).toBe(60);
    });

    it('should create template with valid data as backoffice user', async () => {
      const templateData = {
        ...validTemplateData,
        name: 'Backoffice Created Template',
        companyId: testCompanyId,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${backofficeToken}`)
        .send(templateData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Backoffice Created Template');
    });

    it('should return 400 for invalid weightage sum (not 100%)', async () => {
      const invalidData = {
        ...validTemplateData,
        companyId: testCompanyId,
        details: [
          { lineId: 1, name: 'Equities', weightage: 50 },
          { lineId: 2, name: 'Bonds', weightage: 30 },
          // Missing 20% - total is only 80%
        ],
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('INVALID_WEIGHTAGE');
    });

    it('should return 400 for duplicate lineIds', async () => {
      const invalidData = {
        ...validTemplateData,
        companyId: testCompanyId,
        details: [
          { lineId: 1, name: 'Equities', weightage: 60 },
          { lineId: 1, name: 'Bonds', weightage: 40 }, // Duplicate lineId
        ],
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('DUPLICATE_LINE_ID');
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Missing Fields' }) // Missing companyId, riskLevel, details
        .expect(400);

      expect(JSON.stringify(response.body.message)).toContain('companyId');
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .send({ ...validTemplateData, companyId: testCompanyId })
        .expect(401);
    });

    it('should return 403 for regular user without permission', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ ...validTemplateData, companyId: testCompanyId })
        .expect(403);
    });
  });

  describe('GET /api/v1/portfolio-templates', () => {
    it('should list templates with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter by riskLevel', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ riskLevel: 'high' })
        .expect(200);

      expect(response.body.data.every((t: any) => t.riskLevel === 'high')).toBe(
        true,
      );
    });

    it('should filter by companyId', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ companyId: testCompanyId })
        .expect(200);

      expect(
        response.body.data.every((t: any) => t.companyId === testCompanyId),
      ).toBe(true);
    });

    it('should search by name', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ search: 'Aggressive' })
        .expect(200);

      expect(
        response.body.data.every((t: any) =>
          t.name.toLowerCase().includes('aggressive'),
        ),
      ).toBe(true);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates')
        .expect(401);
    });

    it('should return 403 for regular user', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });
  });

  describe('GET /api/v1/portfolio-templates/:id', () => {
    let templateId: string;

    beforeAll(async () => {
      // Create a template to fetch
      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validTemplateData,
          name: 'Template to Fetch',
          companyId: testCompanyId,
        });
      templateId = response.body.id;
    });

    it('should get template by id with details', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(templateId);
      expect(response.body.name).toBe('Template to Fetch');
      expect(response.body.details).toHaveLength(3);
    });

    it('should return 404 for non-existent template', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/portfolio-templates/PTF-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/portfolio-templates/${templateId}`)
        .expect(401);
    });
  });

  describe('PATCH /api/v1/portfolio-templates/:id', () => {
    let templateId: string;

    beforeAll(async () => {
      // Create a template to update
      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validTemplateData,
          name: 'Template to Update',
          companyId: testCompanyId,
        });
      templateId = response.body.id;
    });

    it('should update template name', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Template Name' })
        .expect(200);

      expect(response.body.name).toBe('Updated Template Name');
    });

    it('should update template riskLevel', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ riskLevel: 'medium' })
        .expect(200);

      expect(response.body.riskLevel).toBe('medium');
    });

    it('should replace template details when provided', async () => {
      const newDetails = [
        { lineId: 1, name: 'New Equities', weightage: 70 },
        { lineId: 2, name: 'New Bonds', weightage: 30 },
      ];

      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ details: newDetails })
        .expect(200);

      expect(response.body.details).toHaveLength(2);
      expect(response.body.details[0].name).toBe('New Equities');
      expect(response.body.details[0].weightage).toBe(70);
    });

    it('should return 400 for invalid weightage in update', async () => {
      const invalidDetails = [
        { lineId: 1, name: 'Equities', weightage: 50 },
        { lineId: 2, name: 'Bonds', weightage: 30 },
      ];

      const response = await request(app.getHttpServer())
        .patch(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ details: invalidDetails })
        .expect(400);

      expect(response.body.error).toBe('INVALID_WEIGHTAGE');
    });

    it('should return 404 for non-existent template', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/portfolio-templates/PTF-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' })
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/portfolio-templates/${templateId}`)
        .send({ name: 'Test' })
        .expect(401);
    });
  });

  describe('DELETE /api/v1/portfolio-templates/:id', () => {
    it('should delete template', async () => {
      // Create a template to delete
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validTemplateData,
          name: 'Template to Delete',
          companyId: testCompanyId,
        });

      const templateId = createResponse.body.id;

      await request(app.getHttpServer())
        .delete(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      // Verify it's deleted (soft delete - should return 404)
      await request(app.getHttpServer())
        .get(`/api/v1/portfolio-templates/${templateId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 404 for non-existent template', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/portfolio-templates/PTF-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/portfolio-templates/PTF-00000001')
        .expect(401);
    });
  });

  describe('POST /api/v1/portfolio-templates/:id/copy', () => {
    let templateId: string;

    beforeAll(async () => {
      // Create a template to copy
      const response = await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validTemplateData,
          name: 'Source Template',
          companyId: testCompanyId,
        });
      templateId = response.body.id;
    });

    it('should copy template with new name', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/portfolio-templates/${templateId}/copy`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Copied Template' })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.id).not.toBe(templateId); // New ID
      expect(response.body.name).toBe('Copied Template');
      expect(response.body.riskLevel).toBe(validTemplateData.riskLevel);
      expect(response.body.details).toHaveLength(3);
      // Verify details are copied
      expect(response.body.details[0].weightage).toBe(60);
    });

    it('should copy template with new name and description', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/portfolio-templates/${templateId}/copy`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Copied with Description',
          description: 'New custom description',
        })
        .expect(201);

      expect(response.body.name).toBe('Copied with Description');
      expect(response.body.description).toBe('New custom description');
    });

    it('should return 404 for non-existent source template', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/portfolio-templates/PTF-99999999/copy')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Copy of Non-existent' })
        .expect(404);
    });

    it('should return 400 for missing name', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/portfolio-templates/${templateId}/copy`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({}) // Missing name
        .expect(400);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/portfolio-templates/${templateId}/copy`)
        .send({ name: 'Test' })
        .expect(401);
    });
  });
});

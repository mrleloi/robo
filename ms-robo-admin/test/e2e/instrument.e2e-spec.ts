import { INestApplication } from '@nestjs/common';
import { TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { InstrumentModule } from '@presentation/modules/instrument.module';
import { AccountModule } from '@presentation/modules/account.module';

import {
  EntityTypes,
  generateTestId,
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

describe('Instrument E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Standard test users using helper
  const testUsers = createStandardTestUsers('instrument', {
    admin: E2E_PASSWORDS.ADMIN,
    backoffice: E2E_PASSWORDS.BACKOFFICE,
    regular: E2E_PASSWORDS.REGULAR,
  });

  let adminToken: string;
  let backofficeToken: string;
  let regularUserToken: string;

  let testCompanyId: string;

  // Test instrument data
  const validInstrumentData = {
    shortName: 'AAPL',
    name: 'Apple Inc.',
    ticker: 'AAPL',
    isin: 'US0378331005',
    currency: 'USD',
    size: 1,
    assetClass: 'equity',
    market: 'nasdaq',
    productClass: 'stock',
    productType: 'common_stock',
    sector: 'Technology',
    riskLevel: 'medium',
    status: 'active',
  };

  // Instrument permissions to add to back office role
  const instrumentPermissions = [
    { code: 'instruments:read', resource: 'instruments', action: 'read' },
    { code: 'instruments:create', resource: 'instruments', action: 'create' },
    { code: 'instruments:update', resource: 'instruments', action: 'update' },
    { code: 'instruments:delete', resource: 'instruments', action: 'delete' },
    { code: 'instruments:manage', resource: 'instruments', action: 'manage' },
  ];

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    const moduleFixture: TestingModule = await createTestModuleBuilder({
      featureModules: [InstrumentModule, AccountModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Use helper to configure app
    configureApp(app);

    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);

    // Seed roles first
    await seedTestRoles(dataSource);

    // Add instrument permissions to back office role using helper
    await addPermissionsToRole(
      dataSource,
      TestRoleIds.BACK_OFFICE_USER,
      instrumentPermissions,
    );

    // Create test company using helper
    testCompanyId = await createTestCompany(
      dataSource,
      'Test Instrument Company',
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

  describe('POST /api/v1/instruments', () => {
    it('should create instrument with valid data as admin', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validInstrumentData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.shortName).toBe(validInstrumentData.shortName);
      expect(response.body.name).toBe(validInstrumentData.name);
      expect(response.body.ticker).toBe(validInstrumentData.ticker);
      expect(response.body.isin).toBe(validInstrumentData.isin);
    });

    it('should create instrument with valid data as backoffice user', async () => {
      const instrumentData = {
        ...validInstrumentData,
        shortName: 'MSFT',
        name: 'Microsoft Corporation',
        ticker: 'MSFT',
        isin: 'US5949181045',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${backofficeToken}`)
        .send(instrumentData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.ticker).toBe('MSFT');
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticker: 'TEST' }) // Missing shortName and name
        .expect(400);

      expect(JSON.stringify(response.body.message)).toContain('shortName');
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .send(validInstrumentData)
        .expect(401);
    });

    it('should return 403 for regular user without permission', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send(validInstrumentData)
        .expect(403);
    });
  });

  describe('GET /api/v1/instruments', () => {
    it('should list instruments with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/instruments')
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

    it('should filter by assetClass', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ assetClass: 'equity' })
        .expect(200);

      expect(
        response.body.data.every((i: any) => i.assetClass === 'equity'),
      ).toBe(true);
    });

    it('should filter by market', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ market: 'nasdaq' })
        .expect(200);

      expect(response.body.data.every((i: any) => i.market === 'nasdaq')).toBe(
        true,
      );
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer()).get('/api/v1/instruments').expect(401);
    });

    it('should return 403 for regular user', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/instruments')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });
  });

  describe('GET /api/v1/instruments/:id', () => {
    let instrumentId: string;

    beforeAll(async () => {
      // Create an instrument to fetch
      const response = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validInstrumentData,
          shortName: 'GOOGL',
          name: 'Alphabet Inc.',
          ticker: 'GOOGL',
          isin: 'US02079K3059',
        });
      instrumentId = response.body.id;
    });

    it('should get instrument by id', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/instruments/${instrumentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(instrumentId);
      expect(response.body.ticker).toBe('GOOGL');
    });

    it('should return 404 for non-existent instrument', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/instruments/INS-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/instruments/${instrumentId}`)
        .expect(401);
    });
  });

  describe('PATCH /api/v1/instruments/:id', () => {
    let instrumentId: string;

    beforeAll(async () => {
      // Create an instrument to update
      const response = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validInstrumentData,
          shortName: 'AMZN',
          name: 'Amazon.com Inc.',
          ticker: 'AMZN',
          isin: 'US0231351067',
        });
      instrumentId = response.body.id;
    });

    it('should update instrument with valid data', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/instruments/${instrumentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Amazon.com, Inc.' })
        .expect(200);

      expect(response.body.name).toBe('Amazon.com, Inc.');
    });

    it('should update ticker when no related records', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/instruments/${instrumentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticker: 'AMZN-NEW' })
        .expect(200);

      expect(response.body.ticker).toBe('AMZN-NEW');
    });

    it('should return 404 for non-existent instrument', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/instruments/INS-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' })
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/instruments/${instrumentId}`)
        .send({ name: 'Test' })
        .expect(401);
    });
  });

  describe('DELETE /api/v1/instruments/:id', () => {
    it('should delete instrument without relations', async () => {
      // Create an instrument to delete
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validInstrumentData,
          shortName: 'TODEL',
          name: 'To Delete Inc.',
          ticker: 'TODEL',
          isin: 'US1234567890',
        });

      const instrumentId = createResponse.body.id;

      await request(app.getHttpServer())
        .delete(`/api/v1/instruments/${instrumentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      // Verify it's deleted (soft delete - should return 404)
      await request(app.getHttpServer())
        .get(`/api/v1/instruments/${instrumentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 404 for non-existent instrument', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/instruments/INS-99999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/instruments/INS-00000001')
        .expect(401);
    });
  });

  describe('GET /api/v1/instruments/export', () => {
    it('should export instruments as CSV', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/instruments/export')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ format: 'csv' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');
    });

    it('should export instruments as JSON', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/instruments/export')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ format: 'json' })
        .expect(200);

      expect(response.headers['content-type']).toContain('application/json');
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/instruments/export')
        .expect(401);
    });
  });

  describe('Side Effect Validation', () => {
    let instrumentWithHoldingsId: string;
    let instrumentWithMovementsId: string;
    let instrumentWithPricesId: string;

    beforeAll(async () => {
      // Create test account group for holdings
      const accountGroupId = generateTestId(EntityTypes.ACCOUNT_GROUP);
      await dataSource.query(
        `INSERT INTO "account_groups" (id, name, category, trade_source, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [accountGroupId, 'Test Instrument Group', 'Cash', 'INTERNAL', 'system'],
      );

      // Create test account
      const accountId = generateTestId(EntityTypes.ACCOUNT);
      await dataSource.query(
        `INSERT INTO "accounts" (id, account_group_id, name, status, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
        [accountId, accountGroupId, 'Test Holding Account', 'active', 'system'],
      );

      // Create instrument with holdings
      const createResponse1 = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validInstrumentData,
          shortName: 'HOLD',
          name: 'Has Holdings Inc.',
          ticker: 'HOLD',
          isin: 'US9999999001',
        });
      instrumentWithHoldingsId = createResponse1.body.id;

      // Insert holding for this instrument (match account_holdings entity structure)
      const holdingId = generateTestId(EntityTypes.ACCOUNT_HOLDING);
      await dataSource.query(
        `INSERT INTO "account_holdings" (id, trade_source, account_id, last_biz_date, instrument_id, f_currency, b_currency, fb_curr_rate, quantity, f_last_done_price, b_last_done_price, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, NOW(), $11, NOW())`,
        [
          holdingId,
          'internal', // TradeSource enum uses lowercase
          accountId,
          instrumentWithHoldingsId,
          'USD',
          'USD',
          1.0,
          100,
          150.0,
          150.0,
          'system',
        ],
      );

      // Create instrument with movements
      const createResponse2 = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validInstrumentData,
          shortName: 'MOVE',
          name: 'Has Movements Inc.',
          ticker: 'MOVE',
          isin: 'US9999999002',
        });
      instrumentWithMovementsId = createResponse2.body.id;

      // Insert movement for this instrument (match account_movements entity structure)
      const movementId = generateTestId(EntityTypes.ACCOUNT_MOVEMENT);
      await dataSource.query(
        `INSERT INTO "account_movements" (id, trade_source, account_id, last_biz_date, trans_ref_code, instrument_id, trans_status, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, NOW(), $7, NOW())`,
        [
          movementId,
          'internal', // TradeSource enum uses lowercase
          accountId,
          'TRN-' + Date.now(),
          instrumentWithMovementsId,
          'pending', // OrderStatus enum uses lowercase
          'system',
        ],
      );

      // Create instrument with prices
      const createResponse3 = await request(app.getHttpServer())
        .post('/api/v1/instruments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validInstrumentData,
          shortName: 'PRICE',
          name: 'Has Prices Inc.',
          ticker: 'PRICE',
          isin: 'US9999999003',
        });
      instrumentWithPricesId = createResponse3.body.id;

      // Insert price for this instrument (match prices entity structure)
      const priceId = generateTestId(EntityTypes.PRICE);
      await dataSource.query(
        `INSERT INTO "prices" (id, instrument_id, trade_date, closing_price, open_price, high_price, low_price, source, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, NOW(), $8, NOW())`,
        [
          priceId,
          instrumentWithPricesId,
          102.0,
          100.0,
          105.0,
          99.0,
          'internal', // TradeSource enum uses lowercase
          'system',
        ],
      );
    });

    it('should return 409 when deleting instrument with holdings', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/instruments/${instrumentWithHoldingsId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(409);

      expect(response.body.error).toBe('INSTRUMENT_IN_USE');
      expect(response.body.message).toContain('holding');
    });

    it('should return 409 when deleting instrument with movements', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/instruments/${instrumentWithMovementsId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(409);

      expect(response.body.error).toBe('INSTRUMENT_IN_USE');
      expect(response.body.message).toContain('movement');
    });

    it('should return 409 when updating ticker of instrument with prices', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/instruments/${instrumentWithPricesId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticker: 'PRICE-NEW' })
        .expect(409);

      expect(response.body.error).toBe('INSTRUMENT_IN_USE');
      expect(response.body.message).toContain('price');
    });

    it('should return 409 when updating ISIN of instrument with holdings', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/instruments/${instrumentWithHoldingsId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isin: 'US0000000000' })
        .expect(409);

      expect(response.body.error).toBe('INSTRUMENT_IN_USE');
      expect(response.body.message).toContain('holding');
    });

    it('should allow updating non-identifier fields on instrument with relations', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/instruments/${instrumentWithHoldingsId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Holdings Inc.' })
        .expect(200);

      expect(response.body.name).toBe('Updated Holdings Inc.');
    });
  });
});

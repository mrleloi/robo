import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { TradingModule } from '@presentation/modules/trading.module';

import {
  EntityTypes,
  generateTestId,
  resetTestIdCounters,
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

describe('Trading E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Regular User - owner of accounts
  const TRADING_USER = createTestUser('tradinguser', TestRoleIds.USER, {
    firstName: 'Trading',
    lastName: 'User',
  });

  // Another User - for testing access denied
  const ANOTHER_TRADING_USER = createTestUser(
    'anothertrader',
    TestRoleIds.USER,
    {
      firstName: 'Another',
      lastName: 'Trader',
    },
  );

  let regularUserToken: string;
  let anotherUserToken: string;

  let regularUserId: string;
  let anotherUserId: string;

  // Test data IDs
  let testCompanyId: string;
  let testAccountGroupId: string;
  let testAccountId: string;
  let anotherUserAccountId: string;
  let testClientId: string;
  let anotherClientId: string;
  let testInstrumentId: string;
  let testInstrument2Id: string;
  let testPriceId: string;
  let testPrice2Id: string;
  let testBalanceId: string;
  let testHoldingId: string;
  let testOrderId: string;

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    const result = await createTestApp({
      modules: [TradingModule],
    });

    app = result.app;
    dataSource = result.dataSource;

    // Seed roles first (required for users)
    await seedTestRoles(dataSource);

    // Create test company (required for users)
    const company = await seedTestCompany(dataSource, 'Test Trading Company');
    testCompanyId = company.id;

    // Create test account group (required for accounts)
    const accountGroup = await seedTestAccountGroup(
      dataSource,
      'Test Trading Group',
      { category: 'Cash', tradeSource: 'INTERNAL' },
    );
    testAccountGroupId = accountGroup.id;

    // Create test users
    const seededRegularUser = await seedTestUser(
      dataSource,
      TRADING_USER,
      testCompanyId,
    );
    regularUserId = seededRegularUser.id;

    const seededAnotherUser = await seedTestUser(
      dataSource,
      ANOTHER_TRADING_USER,
      testCompanyId,
    );
    anotherUserId = seededAnotherUser.id;

    // Create clients for users
    const client1 = await seedTestClient(
      dataSource,
      regularUserId,
      'Test Trading Client',
    );
    testClientId = client1.id;

    const client2 = await seedTestClient(
      dataSource,
      anotherUserId,
      'Another Trading Client',
    );
    anotherClientId = client2.id;

    // Create test accounts
    const account1 = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      'Trading Account',
      { shortName: 'Trade' },
    );
    testAccountId = account1.id;

    const account2 = await seedTestAccount(
      dataSource,
      testAccountGroupId,
      'Another Trading Account',
      { shortName: 'AnotherTrade' },
    );
    anotherUserAccountId = account2.id;

    // Create client_accounts to establish ownership
    await seedClientAccount(dataSource, testClientId, testAccountId);
    await seedClientAccount(dataSource, anotherClientId, anotherUserAccountId);

    // Create test instruments
    testInstrumentId = generateTestId(EntityTypes.INSTRUMENT);
    await dataSource.query(
      `INSERT INTO "instruments" (id, name, short_name, ticker, asset_class, market, currency, status, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testInstrumentId,
        'Test Stock ABC',
        'ABC',
        'ABC',
        'equity',
        'sgx',
        'SGD',
        'active',
        'system',
      ],
    );

    testInstrument2Id = generateTestId(EntityTypes.INSTRUMENT);
    await dataSource.query(
      `INSERT INTO "instruments" (id, name, short_name, ticker, asset_class, market, currency, status, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testInstrument2Id,
        'Test Stock XYZ',
        'XYZ',
        'XYZ',
        'equity',
        'sgx',
        'SGD',
        'active',
        'system',
      ],
    );

    // Create test prices for instruments
    testPriceId = generateTestId(EntityTypes.PRICE);
    await dataSource.query(
      `INSERT INTO "prices" (id, instrument_id, trade_date, closing_price, open_price, high_price, low_price, volume, source, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testPriceId,
        testInstrumentId,
        10.5, // closing price
        10.0, // open
        11.0, // high
        9.5, // low
        100000, // volume
        'internal',
        'system',
      ],
    );

    testPrice2Id = generateTestId(EntityTypes.PRICE);
    await dataSource.query(
      `INSERT INTO "prices" (id, instrument_id, trade_date, closing_price, open_price, high_price, low_price, volume, source, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testPrice2Id,
        testInstrument2Id,
        25.0, // closing price
        24.5, // open
        26.0, // high
        24.0, // low
        50000, // volume
        'internal',
        'system',
      ],
    );

    // Create test account balance (cash for buying)
    testBalanceId = generateTestId(EntityTypes.ACCOUNT_BALANCE);
    await dataSource.query(
      `INSERT INTO "account_balances" (id, trade_source, account_id, last_biz_date, f_currency, b_currency, fb_curr_rate, f_amount, b_amount, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        testBalanceId,
        'internal',
        testAccountId,
        'SGD',
        'SGD',
        1.0, // exchange rate
        50000.0, // foreign amount (SGD)
        50000.0, // base amount (SGD)
        'system',
      ],
    );

    // Create test account holding (shares for selling)
    testHoldingId = generateTestId(EntityTypes.ACCOUNT_HOLDING);
    await dataSource.query(
      `INSERT INTO "account_holdings" (id, trade_source, account_id, last_biz_date, instrument_id, f_currency, b_currency, fb_curr_rate, quantity, f_last_done_price, b_last_done_price, f_value, b_value, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), $13, NOW())`,
      [
        testHoldingId,
        'internal',
        testAccountId,
        testInstrumentId,
        'SGD',
        'SGD',
        1.0, // exchange rate
        1000, // quantity
        10.5, // last done price
        10.5, // base currency price
        10500.0, // value in foreign currency
        10500.0, // value in base currency
        'system',
      ],
    );

    // Create a test order (account movement) for read tests
    testOrderId = generateTestId(EntityTypes.ACCOUNT_MOVEMENT);
    await dataSource.query(
      `INSERT INTO "account_movements" (id, trade_source, account_id, last_biz_date, trans_ref_code, instrument_id, f_currency, b_currency, trans_code, trans_sub_code, trans_desc, quantity, f_price, f_amount, b_price, b_amount, due_date, trans_status, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW() + INTERVAL '2 days', $16, $17, NOW(), $17, NOW())`,
      [
        testOrderId,
        'internal',
        testAccountId,
        `ORD-${Date.now()}-TEST01`,
        testInstrumentId,
        'SGD',
        'SGD',
        'BUY',
        'MARKET',
        'BUY 100 units of ABC',
        100, // quantity
        10.5, // price
        1050.0, // amount
        10.5, // base price
        1050.0, // base amount
        'new', // status
        'system',
      ],
    );

    // Sync profile_numbers to prevent ID conflicts
    await syncProfileNumbers(dataSource);

    // Login users and get tokens
    regularUserToken = await loginAndGetToken(
      app,
      TRADING_USER.username,
      TRADING_USER.password,
    );

    anotherUserToken = await loginAndGetToken(
      app,
      ANOTHER_TRADING_USER.username,
      ANOTHER_TRADING_USER.password,
    );
  });

  afterAll(async () => {
    await closeTestApp(app, dataSource);
  });

  // ============================================================================
  // GET /api/v1/orders - List Orders
  // ============================================================================
  describe('GET /api/v1/orders', () => {
    it('should return list of orders (paginated)', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.items)).toBe(true);
    });

    it('should support pagination parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ page: 1, limit: 10 })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(10);
    });

    it('should support filter by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ status: 'new' })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
      // All items should have status 'new' if returned
      if (response.body.items.length > 0) {
        response.body.items.forEach((item: { status: string }) => {
          expect(item.status).toBe('new');
        });
      }
    });

    it('should support filter by side', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ side: 'buy' })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
    });

    it('should support filter by date range', async () => {
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - 7);
      const toDate = new Date();
      toDate.setDate(toDate.getDate() + 1);

      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({
          fromDate: fromDate.toISOString().split('T')[0],
          toDate: toDate.toISOString().split('T')[0],
        })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
    });

    it('should support filter by accountId', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ accountId: testAccountId })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer()).get('/api/v1/orders').expect(401);
    });
  });

  // ============================================================================
  // GET /api/v1/orders/open - Open Orders
  // ============================================================================
  describe('GET /api/v1/orders/open', () => {
    it('should return open orders only', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders/open')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('orders');
      expect(Array.isArray(response.body.orders)).toBe(true);
    });

    it('should filter open orders by accountId', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders/open')
        .query({ accountId: testAccountId })
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('orders');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/orders/open')
        .expect(401);
    });
  });

  // ============================================================================
  // GET /api/v1/orders/:id - Get Order by ID
  // ============================================================================
  describe('GET /api/v1/orders/:id', () => {
    it('should return order by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orders/${testOrderId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('transRefCode');
      expect(response.body).toHaveProperty('accountId');
      expect(response.body).toHaveProperty('instrumentId');
      expect(response.body).toHaveProperty('side');
      expect(response.body).toHaveProperty('orderType');
      expect(response.body).toHaveProperty('quantity');
      expect(response.body).toHaveProperty('status');
    });

    it('should return 404 for non-existent order', () => {
      return request(app.getHttpServer())
        .get('/api/v1/orders/MOV-99999999')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when accessing another users order', async () => {
      // Create an order for another user first
      const anotherOrderId = generateTestId(EntityTypes.ACCOUNT_MOVEMENT);
      await dataSource.query(
        `INSERT INTO "account_movements" (id, trade_source, account_id, last_biz_date, trans_ref_code, instrument_id, f_currency, b_currency, trans_code, trans_sub_code, trans_desc, quantity, f_price, f_amount, b_price, b_amount, due_date, trans_status, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW() + INTERVAL '2 days', $16, $17, NOW(), $17, NOW())`,
        [
          anotherOrderId,
          'internal',
          anotherUserAccountId,
          `ORD-${Date.now()}-OTHER`,
          testInstrumentId,
          'SGD',
          'SGD',
          'BUY',
          'MARKET',
          'BUY 50 units of ABC',
          50,
          10.5,
          525.0,
          10.5,
          525.0,
          'new',
          'system',
        ],
      );

      // Regular user should not be able to access another user's order
      return request(app.getHttpServer())
        .get(`/api/v1/orders/${anotherOrderId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/orders/${testOrderId}`)
        .expect(401);
    });
  });

  // ============================================================================
  // POST /api/v1/orders - Place Order
  // ============================================================================
  describe('POST /api/v1/orders', () => {
    it('should place a buy order successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 50,
        })
        .expect(201);

      expect(response.body).toHaveProperty('orderId');
      expect(response.body).toHaveProperty('transRefCode');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('settlementDate');
      expect(response.body.status).toBe('new');
    });

    it('should place a sell order successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'sell',
          orderType: 'market',
          quantity: 10,
        })
        .expect(201);

      expect(response.body).toHaveProperty('orderId');
      expect(response.body).toHaveProperty('transRefCode');
      expect(response.body.status).toBe('new');
    });

    it('should place a limit order with price', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'limit',
          quantity: 20,
          limitPrice: 10.0,
        })
        .expect(201);

      expect(response.body).toHaveProperty('orderId');
      expect(response.body.status).toBe('new');
    });

    it('should return 400 for missing required fields', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          // missing instrumentId, side, orderType, quantity
        })
        .expect(400);
    });

    it('should return 400 for invalid side value', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'invalid',
          orderType: 'market',
          quantity: 50,
        })
        .expect(400);
    });

    it('should return 400 for invalid order type', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'invalid',
          quantity: 50,
        })
        .expect(400);
    });

    it('should return 400 for zero quantity', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 0,
        })
        .expect(400);
    });

    it('should return 400 for negative quantity', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: -10,
        })
        .expect(400);
    });

    it('should return 403 when placing order on another users account', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: anotherUserAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 50,
        })
        .expect(403);
    });

    it('should return 404 for non-existent account', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: 'ACC-99999999',
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 50,
        })
        .expect(404);
    });

    it('should return 404 for non-existent instrument', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: 'INS-99999999',
          side: 'buy',
          orderType: 'market',
          quantity: 50,
        })
        .expect(404);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 50,
        })
        .expect(401);
    });
  });

  // ============================================================================
  // POST /api/v1/orders/:id/cancel - Cancel Order
  // ============================================================================
  describe('POST /api/v1/orders/:id/cancel', () => {
    let cancelableOrderId: string;

    beforeAll(async () => {
      // Create a pending order that can be cancelled
      // Use unique ID to avoid conflicts with API-generated IDs
      // (generateTestId counter gets out of sync after API calls create records)
      // Keep ID under 20 chars for varchar(20) column
      cancelableOrderId = `MOV-CAN-${Date.now().toString(36)}`;
      await dataSource.query(
        `INSERT INTO "account_movements" (id, trade_source, account_id, last_biz_date, trans_ref_code, instrument_id, f_currency, b_currency, trans_code, trans_sub_code, trans_desc, quantity, f_price, f_amount, b_price, b_amount, due_date, trans_status, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW() + INTERVAL '2 days', $16, $17, NOW(), $17, NOW())`,
        [
          cancelableOrderId,
          'internal',
          testAccountId,
          `ORD-${Date.now()}-CANCEL`,
          testInstrumentId,
          'SGD',
          'SGD',
          'BUY',
          'MARKET',
          'BUY 25 units of ABC for cancel test',
          25,
          10.5,
          262.5,
          10.5,
          262.5,
          'pending', // pending status can be cancelled
          'system',
        ],
      );
    });

    it('should cancel a pending order', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/orders/${cancelableOrderId}/cancel`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('orderId');
      expect(response.body).toHaveProperty('transRefCode');
      expect(response.body).toHaveProperty('previousStatus');
      expect(response.body).toHaveProperty('currentStatus');
      expect(response.body).toHaveProperty('message');
      expect(response.body.currentStatus).toBe('cancelled');
    });

    it('should return 404 for non-existent order', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders/MOV-99999999/cancel')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when another user tries to cancel order', async () => {
      // Create a new pending order for regular user
      // Use unique ID to avoid conflicts with API-generated IDs
      // Keep ID under 20 chars for varchar(20) column
      const orderToCancelId = `MOV-DNY-${Date.now().toString(36)}`;
      await dataSource.query(
        `INSERT INTO "account_movements" (id, trade_source, account_id, last_biz_date, trans_ref_code, instrument_id, f_currency, b_currency, trans_code, trans_sub_code, trans_desc, quantity, f_price, f_amount, b_price, b_amount, due_date, trans_status, created_by, created_at, updated_by, updated_at)
         VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW() + INTERVAL '2 days', $16, $17, NOW(), $17, NOW())`,
        [
          orderToCancelId,
          'internal',
          testAccountId,
          `ORD-${Date.now()}-DENY`,
          testInstrumentId,
          'SGD',
          'SGD',
          'BUY',
          'MARKET',
          'BUY 30 units of ABC for deny test',
          30,
          10.5,
          315.0,
          10.5,
          315.0,
          'pending',
          'system',
        ],
      );

      // Another user should not be able to cancel regular user's order
      return request(app.getHttpServer())
        .post(`/api/v1/orders/${orderToCancelId}/cancel`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post(`/api/v1/orders/${testOrderId}/cancel`)
        .expect(401);
    });
  });

  // ============================================================================
  // GET /api/v1/accounts/:id/holdings - Account Holdings
  // ============================================================================
  describe('GET /api/v1/accounts/:id/holdings', () => {
    it('should return holdings with valuation', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/holdings`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('accountId');
      expect(response.body).toHaveProperty('holdings');
      expect(response.body).toHaveProperty('totalMarketValue');
      expect(response.body).toHaveProperty('totalCostBasis');
      expect(response.body).toHaveProperty('totalUnrealizedPL');
      expect(response.body).toHaveProperty('currency');
      expect(Array.isArray(response.body.holdings)).toBe(true);
    });

    it('should return 404 for non-existent account', () => {
      return request(app.getHttpServer())
        .get('/api/v1/accounts/ACC-99999999/holdings')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when accessing another users holdings', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${anotherUserAccountId}/holdings`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/holdings`)
        .expect(401);
    });
  });

  // ============================================================================
  // GET /api/v1/accounts/:id/balances - Account Balances
  // ============================================================================
  describe('GET /api/v1/accounts/:id/balances', () => {
    it('should return cash balances', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/balances`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('accountId');
      expect(response.body).toHaveProperty('balances');
      expect(response.body).toHaveProperty('totalInBaseCurrency');
      expect(response.body).toHaveProperty('baseCurrency');
      expect(Array.isArray(response.body.balances)).toBe(true);
    });

    it('should return 404 for non-existent account', () => {
      return request(app.getHttpServer())
        .get('/api/v1/accounts/ACC-99999999/balances')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when accessing another users balances', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${anotherUserAccountId}/balances`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/balances`)
        .expect(401);
    });
  });

  // ============================================================================
  // GET /api/v1/accounts/:id/summary - Account Summary
  // ============================================================================
  describe('GET /api/v1/accounts/:id/summary', () => {
    it('should return account summary', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/summary`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('accountId');
      expect(response.body).toHaveProperty('accountName');
      expect(response.body).toHaveProperty('totalValue');
      expect(response.body).toHaveProperty('cashBalance');
      expect(response.body).toHaveProperty('holdingsValue');
      expect(response.body).toHaveProperty('totalCostBasis');
      expect(response.body).toHaveProperty('totalUnrealizedPL');
      expect(response.body).toHaveProperty('holdingsCount');
      expect(response.body).toHaveProperty('openOrdersCount');
      expect(response.body).toHaveProperty('currency');
    });

    it('should return 404 for non-existent account', () => {
      return request(app.getHttpServer())
        .get('/api/v1/accounts/ACC-99999999/summary')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(404);
    });

    it('should return 403 when accessing another users summary', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${anotherUserAccountId}/summary`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/summary`)
        .expect(401);
    });
  });

  // ============================================================================
  // Complete Trading Workflow E2E
  // ============================================================================
  describe('Complete Trading Workflow', () => {
    it('should complete a full buy order workflow', async () => {
      // Step 1: Check account summary before order
      const summaryBefore = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/summary`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(summaryBefore.body.accountId).toBe(testAccountId);

      // Step 2: Check available balance
      const balances = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/balances`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(balances.body.balances.length).toBeGreaterThanOrEqual(0);

      // Step 3: Place a buy order
      const orderResponse = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrument2Id,
          side: 'buy',
          orderType: 'market',
          quantity: 10,
        })
        .expect(201);

      expect(orderResponse.body.orderId).toBeDefined();
      const newOrderId = orderResponse.body.orderId;

      // Step 4: Verify order appears in order list
      const orders = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      const foundOrder = orders.body.items.find(
        (o: { id: string }) => o.id === newOrderId,
      );
      expect(foundOrder).toBeDefined();

      // Step 5: Verify order details
      const orderDetails = await request(app.getHttpServer())
        .get(`/api/v1/orders/${newOrderId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(orderDetails.body.id).toBe(newOrderId);
      expect(orderDetails.body.accountId).toBe(testAccountId);
      expect(orderDetails.body.instrumentId).toBe(testInstrument2Id);
    });
  });

  // ============================================================================
  // Token/Auth Error Tests
  // ============================================================================
  describe('Token Errors', () => {
    it('should return 401 for invalid token on orders', () => {
      return request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should return 401 for invalid token on holdings', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/holdings`)
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should return 401 for missing Authorization header', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 10,
        })
        .expect(401);
    });
  });
});

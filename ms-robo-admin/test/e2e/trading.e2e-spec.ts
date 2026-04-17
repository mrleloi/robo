import { Test, TestingModule } from '@nestjs/testing';
import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { DataSource, DataSourceOptions } from 'typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import * as bcrypt from 'bcryptjs';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { IdentityModule } from '@presentation/modules/identity.module';
import { PersistenceModule } from '@persistence/persistence.module';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';
import { TradingModule } from '@presentation/modules/trading.module';
import {
  OrderStatus,
  TradeSource,
  EntityStatus,
} from '@persistence/entities/enums';

import { authConfig, appConfig, redisConfig } from '@infrastructure/config';
import { databaseConfig } from '@persistence/config';
import {
  generateTestId,
  resetTestIdCounters,
  syncProfileNumbers,
  seedTestRoles,
  TestRoleIds,
  EntityTypes,
} from './helpers/test-id-generator';
import { E2E_PASSWORDS } from '../fixtures/test-credentials';

describe('Trading E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  // Regular User - can place/cancel orders
  const REGULAR_USER = {
    username: 'tradinguser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Trading',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  };

  // Another Regular User - for testing cross-user access
  const ANOTHER_USER = {
    username: 'anothertrader',
    password: E2E_PASSWORDS.ANOTHER,
    firstName: 'Another',
    lastName: 'Trader',
    roleId: TestRoleIds.USER,
  };

  let regularUserToken: string;
  let anotherUserToken: string;

  let regularUserId: string;
  let anotherUserId: string;

  // Test data IDs
  let testAccountId: string;
  let testAccountGroupId: string;
  let testInstrumentId: string;
  let testClientId: string;
  let testOrderId: string;

  beforeAll(async () => {
    // Reset ID counters for fresh test run
    resetTestIdCounters();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [authConfig, appConfig, databaseConfig, redisConfig],
          ignoreEnvFile: false,
        }),
        EventEmitterModule.forRoot(),
        TypeOrmModule.forRootAsync({
          useClass: TypeOrmConfigService,
          dataSourceFactory: async (options: DataSourceOptions | undefined) => {
            if (!options) {
              throw new Error('DataSource options are required');
            }
            const testOptions: DataSourceOptions = {
              ...options,
              logging: false,
              synchronize: true,
              dropSchema: true,
            };
            return new DataSource(testOptions).initialize();
          },
        }),
        PersistenceModule,
        IdentityModule,
        TradingModule,
      ],
      providers: [
        {
          provide: APP_GUARD,
          useClass: JwtAuthGuard,
        },
        {
          provide: APP_FILTER,
          useClass: DomainExceptionFilter,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    dataSource = moduleFixture.get<DataSource>(DataSource);

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    app.useGlobalInterceptors(
      new ClassSerializerInterceptor(app.get(Reflector)),
    );

    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
    });

    await app.init();

    // Seed roles and permissions
    await seedTestRoles(dataSource);

    // Create test company FIRST (required for users)
    const testCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $3, NOW())`,
      [testCompanyId, 'Test Trading Company', 'system'],
    );

    // Create test users with hashed passwords (after company is created)
    const hashedPasswordRegular = await bcrypt.hash(REGULAR_USER.password, 10);
    const hashedPasswordAnother = await bcrypt.hash(ANOTHER_USER.password, 10);
    regularUserId = generateTestId(EntityTypes.USER);
    anotherUserId = generateTestId(EntityTypes.USER);

    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        regularUserId,
        REGULAR_USER.username,
        hashedPasswordRegular,
        REGULAR_USER.firstName,
        REGULAR_USER.lastName,
        REGULAR_USER.roleId,
        testCompanyId,
      ],
    );

    await dataSource.query(
      `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        anotherUserId,
        ANOTHER_USER.username,
        hashedPasswordAnother,
        ANOTHER_USER.firstName,
        ANOTHER_USER.lastName,
        ANOTHER_USER.roleId,
        testCompanyId,
      ],
    );

    // Create test account group
    testAccountGroupId = generateTestId(EntityTypes.ACCOUNT_GROUP);
    await dataSource.query(
      `INSERT INTO "account_groups" (id, name, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $3, NOW())`,
      [testAccountGroupId, 'Test Trading Group', 'system'],
    );

    // Create test account
    testAccountId = generateTestId(EntityTypes.ACCOUNT);
    await dataSource.query(
      `INSERT INTO "accounts" (id, name, status, account_group_id, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testAccountId,
        'Test Trading Account',
        'active',
        testAccountGroupId,
        'system',
      ],
    );

    // Create test client and link to account
    testClientId = generateTestId(EntityTypes.CLIENT);
    await dataSource.query(
      `INSERT INTO "clients" (id, name, user_id, status, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
      [
        testClientId,
        'Trading Test Client',
        regularUserId,
        EntityStatus.ACTIVE,
        'system',
      ],
    );

    // Link client to account
    const clientAccountId = generateTestId(EntityTypes.CLIENT_ACCOUNT);
    await dataSource.query(
      `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
      [clientAccountId, testClientId, testAccountId, 'Single', 1, 'system'],
    );

    // Create test instrument
    testInstrumentId = generateTestId(EntityTypes.INSTRUMENT);
    await dataSource.query(
      `INSERT INTO "instruments" (id, name, short_name, ticker, currency, status, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $7, NOW())`,
      [
        testInstrumentId,
        'Test Stock ABC',
        'ABC',
        'ABC',
        'SGD',
        EntityStatus.ACTIVE,
        'system',
      ],
    );

    // Create price for the instrument
    const priceId = generateTestId(EntityTypes.PRICE);
    await dataSource.query(
      `INSERT INTO "prices" (id, instrument_id, trade_date, closing_price, open_price, high_price, low_price, source, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, NOW(), $8, NOW())`,
      [
        priceId,
        testInstrumentId,
        10.25, // closing price
        10.0, // open price
        10.5, // high price
        9.5, // low price
        TradeSource.INTERNAL,
        'system',
      ],
    );

    // Create account balance for the user
    const balanceId = generateTestId(EntityTypes.ACCOUNT_BALANCE);
    await dataSource.query(
      `INSERT INTO "account_balances" (id, trade_source, account_id, last_biz_date, f_currency, b_currency, fb_curr_rate, f_amount, b_amount, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, NOW(), $9, NOW())`,
      [
        balanceId,
        TradeSource.INTERNAL,
        testAccountId,
        'SGD',
        'SGD',
        1.0,
        50000, // Available balance
        50000,
        'system',
      ],
    );

    // Create account holding (for sell order tests)
    const holdingId = generateTestId(EntityTypes.ACCOUNT_HOLDING);
    await dataSource.query(
      `INSERT INTO "account_holdings" (id, trade_source, account_id, last_biz_date, instrument_id, f_currency, b_currency, fb_curr_rate, quantity, f_last_done_price, b_last_done_price, f_value, b_value, created_by, created_at, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), $13, NOW())`,
      [
        holdingId,
        TradeSource.INTERNAL,
        testAccountId,
        testInstrumentId,
        'SGD',
        'SGD',
        1.0,
        1000, // 1000 shares
        10.0,
        10.0,
        10000, // cost basis
        10000,
        'system',
      ],
    );

    // Sync profile numbers
    await syncProfileNumbers(dataSource);

    // Login users and get tokens
    const loginAndGetToken = async (username: string, password: string) => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username, password });
      return response.body.token;
    };

    regularUserToken = await loginAndGetToken(
      REGULAR_USER.username,
      REGULAR_USER.password,
    );
    anotherUserToken = await loginAndGetToken(
      ANOTHER_USER.username,
      ANOTHER_USER.password,
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  // Reset mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================================
  // PLACE ORDER TESTS
  // ============================================================================
  describe('Place Order (POST /api/v1/orders)', () => {
    it('should place a market buy order successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 100,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('orderId');
      expect(response.body).toHaveProperty('transRefCode');
      expect(response.body.status).toBe(OrderStatus.NEW);
      expect(response.body.message).toContain('Buy order placed successfully');

      testOrderId = response.body.orderId;
    });

    it('should place a limit sell order successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'sell',
          orderType: 'limit',
          quantity: 100,
          limitPrice: 11.0,
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe(OrderStatus.NEW);
      expect(response.body.message).toContain('Sell order placed successfully');
    });

    it('should reject order from unauthorized user (account not owned)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 10,
        });

      // AccountAccessDeniedForOrderError returns 422 (unprocessable entity)
      expect(response.status).toBe(422);
    });

    it('should reject order without authentication', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 100,
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for missing accountId', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 100,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing instrumentId', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          side: 'buy',
          orderType: 'market',
          quantity: 100,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for invalid side value', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'invalid',
          orderType: 'market',
          quantity: 100,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for invalid orderType value', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'invalid',
          quantity: 100,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for negative quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: -100,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for zero quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 0,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for negative limit price', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'limit',
          quantity: 100,
          limitPrice: -10.0,
        });

      expect(response.status).toBe(400);
    });
  });

  // ============================================================================
  // GET ORDERS TESTS
  // ============================================================================
  describe('Get Orders (GET /api/v1/orders)', () => {
    it('should list user orders', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.items)).toBe(true);
    });

    it('should filter orders by account', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ accountId: testAccountId })
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      response.body.items.forEach((order: any) => {
        expect(order.accountId).toBe(testAccountId);
      });
    });

    it('should filter orders by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ status: OrderStatus.NEW })
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      response.body.items.forEach((order: any) => {
        expect(order.status).toBe(OrderStatus.NEW);
      });
    });

    it('should support pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .query({ page: 1, limit: 5 })
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(5);
      expect(response.body.items.length).toBeLessThanOrEqual(5);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/orders');

      expect(response.status).toBe(401);
    });
  });

  // ============================================================================
  // GET ORDER BY ID TESTS
  // ============================================================================
  describe('Get Order By ID (GET /api/v1/orders/:id)', () => {
    it('should get order details by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orders/${testOrderId}`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(testOrderId);
      expect(response.body).toHaveProperty('transRefCode');
      expect(response.body).toHaveProperty('instrumentName');
      expect(response.body).toHaveProperty('quantity');
      expect(response.body).toHaveProperty('price');
    });

    it('should reject access to order from another user', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orders/${testOrderId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      // AccountAccessDeniedForOrderError returns 422 (unprocessable entity)
      expect(response.status).toBe(422);
    });

    it('should return 422 for non-existent order', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders/MOV-99999999')
        .set('Authorization', `Bearer ${regularUserToken}`);

      // OrderNotFoundError returns 422 (unprocessable entity - default)
      expect(response.status).toBe(422);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/orders/${testOrderId}`,
      );

      expect(response.status).toBe(401);
    });
  });

  // ============================================================================
  // GET OPEN ORDERS TESTS
  // ============================================================================
  describe('Get Open Orders (GET /api/v1/orders/open)', () => {
    it('should list open orders', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders/open')
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('orders');
      expect(Array.isArray(response.body.orders)).toBe(true);

      response.body.orders.forEach((order: any) => {
        expect([
          OrderStatus.NEW,
          OrderStatus.PENDING,
          OrderStatus.PARTIAL_FILL,
        ]).toContain(order.status);
      });
    });

    it('should filter open orders by account', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders/open')
        .query({ accountId: testAccountId })
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('orders');
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        '/api/v1/orders/open',
      );

      expect(response.status).toBe(401);
    });
  });

  // ============================================================================
  // CANCEL ORDER TESTS
  // ============================================================================
  describe('Cancel Order (POST /api/v1/orders/:id/cancel)', () => {
    it('should cancel a new order', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/orders/${testOrderId}/cancel`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.orderId).toBe(testOrderId);
      expect(response.body.previousStatus).toBe(OrderStatus.NEW);
      expect(response.body.currentStatus).toBe(OrderStatus.CANCELLED);
      expect(response.body.message).toContain('cancelled');
    });

    it('should reject cancellation of already cancelled order', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/orders/${testOrderId}/cancel`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      // OrderCannotBeCancelledError returns 422 (unprocessable entity - default)
      expect(response.status).toBe(422);
    });

    it('should reject cancellation from unauthorized user', async () => {
      // Create a new order first
      const orderResponse = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          accountId: testAccountId,
          instrumentId: testInstrumentId,
          side: 'buy',
          orderType: 'market',
          quantity: 10,
        });

      const newOrderId = orderResponse.body.orderId;

      const response = await request(app.getHttpServer())
        .post(`/api/v1/orders/${newOrderId}/cancel`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      // AccountAccessDeniedForOrderError returns 422 (unprocessable entity)
      expect(response.status).toBe(422);
    });

    it('should return 422 for non-existent order', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orders/MOV-99999999/cancel')
        .set('Authorization', `Bearer ${regularUserToken}`);

      // OrderNotFoundError returns 422 (unprocessable entity - default)
      expect(response.status).toBe(422);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).post(
        `/api/v1/orders/${testOrderId}/cancel`,
      );

      expect(response.status).toBe(401);
    });
  });

  // ============================================================================
  // ACCOUNT HOLDINGS TESTS
  // ============================================================================
  describe('Account Holdings (GET /api/v1/accounts/:id/holdings)', () => {
    it('should get account holdings with valuation', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/holdings`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.accountId).toBe(testAccountId);
      expect(response.body).toHaveProperty('holdings');
      expect(response.body).toHaveProperty('totalMarketValue');
      expect(response.body).toHaveProperty('totalCostBasis');
      expect(response.body).toHaveProperty('totalUnrealizedPL');
      expect(Array.isArray(response.body.holdings)).toBe(true);
    });

    it('should reject access from unauthorized user', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/holdings`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      // AccountAccessDeniedForOrderError returns 422 (unprocessable entity)
      expect(response.status).toBe(422);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/accounts/${testAccountId}/holdings`,
      );

      expect(response.status).toBe(401);
    });
  });

  // ============================================================================
  // ACCOUNT BALANCES TESTS
  // ============================================================================
  describe('Account Balances (GET /api/v1/accounts/:id/balances)', () => {
    it('should get account balances', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/balances`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.accountId).toBe(testAccountId);
      expect(response.body).toHaveProperty('balances');
      expect(response.body).toHaveProperty('totalInBaseCurrency');
      expect(response.body).toHaveProperty('baseCurrency');
      expect(Array.isArray(response.body.balances)).toBe(true);
    });

    it('should reject access from unauthorized user', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/balances`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      // AccountAccessDeniedForOrderError returns 422 (unprocessable entity)
      expect(response.status).toBe(422);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/accounts/${testAccountId}/balances`,
      );

      expect(response.status).toBe(401);
    });
  });

  // ============================================================================
  // ACCOUNT SUMMARY TESTS
  // ============================================================================
  describe('Account Summary (GET /api/v1/accounts/:id/summary)', () => {
    it('should get account summary', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/summary`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.accountId).toBe(testAccountId);
      expect(response.body).toHaveProperty('totalValue');
      expect(response.body).toHaveProperty('cashBalance');
      expect(response.body).toHaveProperty('holdingsValue');
      expect(response.body).toHaveProperty('holdingsCount');
      expect(response.body).toHaveProperty('openOrdersCount');
    });

    it('should reject access from unauthorized user', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/accounts/${testAccountId}/summary`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      // AccountAccessDeniedForOrderError returns 422 (unprocessable entity)
      expect(response.status).toBe(422);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/accounts/${testAccountId}/summary`,
      );

      expect(response.status).toBe(401);
    });
  });
});

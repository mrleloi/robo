/**
 * Test Seeding Utilities
 * Common database seeding functions for E2E tests.
 */
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { INestApplication } from '@nestjs/common';

import {
  EntityTypes,
  generateTestId,
  seedTestRoles,
  syncProfileNumbers,
} from './test-id-generator';
import type { TestUserDefinition } from './test-users';

// Re-export commonly used utilities from test-id-generator for convenience
export { seedTestRoles, syncProfileNumbers };

/**
 * Result of seeding a company
 */
export interface SeededCompany {
  id: string;
  name: string;
}

/**
 * Result of seeding an account group
 */
export interface SeededAccountGroup {
  id: string;
  name: string;
  category?: string;
  tradeSource?: string;
}

/**
 * Result of seeding an account
 */
export interface SeededAccount {
  id: string;
  name: string;
  accountGroupId: string;
}

/**
 * Result of seeding a user
 */
export interface SeededUser {
  id: string;
  username: string;
  roleId: string;
}

/**
 * Result of seeding a client
 */
export interface SeededClient {
  id: string;
  userId: string;
  name?: string;
}

/**
 * Result of seeding test data
 */
export interface SeededTestData {
  company: SeededCompany;
  accountGroup: SeededAccountGroup;
  users: Map<string, SeededUser>;
  clients: Map<string, SeededClient>;
}

/**
 * Create a test company in the database.
 *
 * @param dataSource - TypeORM DataSource
 * @param name - Company name (default: 'Test Company')
 * @returns The seeded company data
 */
export async function seedTestCompany(
  dataSource: DataSource,
  name: string = 'Test Company',
): Promise<SeededCompany> {
  const id = generateTestId(EntityTypes.COMPANY);
  await dataSource.query(
    `INSERT INTO "companies" (id, name, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, NOW(), $3, NOW())`,
    [id, name, 'system'],
  );
  return { id, name };
}

/**
 * Create a test account group in the database.
 *
 * @param dataSource - TypeORM DataSource
 * @param name - Account group name (default: 'Test Account Group')
 * @param options - Optional category and trade source
 * @returns The seeded account group data
 */
export async function seedTestAccountGroup(
  dataSource: DataSource,
  name: string = 'Test Account Group',
  options: { category?: string; tradeSource?: string } = {},
): Promise<SeededAccountGroup> {
  const { category = 'Cash', tradeSource = 'INTERNAL' } = options;
  const id = generateTestId(EntityTypes.ACCOUNT_GROUP);

  await dataSource.query(
    `INSERT INTO "account_groups" (id, name, category, trade_source, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
    [id, name, category, tradeSource, 'system'],
  );

  return { id, name, category, tradeSource };
}

/**
 * Create a test account in the database.
 *
 * @param dataSource - TypeORM DataSource
 * @param accountGroupId - ID of the account group
 * @param name - Account name (default: 'Test Account')
 * @param options - Optional short name and status
 * @returns The seeded account data
 */
export async function seedTestAccount(
  dataSource: DataSource,
  accountGroupId: string,
  name: string = 'Test Account',
  options: { shortName?: string; status?: string } = {},
): Promise<SeededAccount> {
  const { shortName, status = 'active' } = options;
  const id = generateTestId(EntityTypes.ACCOUNT);

  await dataSource.query(
    `INSERT INTO "accounts" (id, name, short_name, account_group_id, status, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
    [
      id,
      name,
      shortName || name.substring(0, 20),
      accountGroupId,
      status,
      'system',
    ],
  );

  return { id, name, accountGroupId };
}

/**
 * Create a test user in the database.
 *
 * @param dataSource - TypeORM DataSource
 * @param user - User definition
 * @param companyId - Company ID to associate with user
 * @returns The seeded user data
 */
export async function seedTestUser(
  dataSource: DataSource,
  user: TestUserDefinition,
  companyId: string,
): Promise<SeededUser> {
  const id = generateTestId(EntityTypes.USER);
  const hashedPassword = await bcrypt.hash(user.password, 10);

  await dataSource.query(
    `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      user.username,
      hashedPassword,
      user.firstName,
      user.lastName,
      user.roleId,
      companyId,
    ],
  );

  return { id, username: user.username, roleId: user.roleId };
}

/**
 * Create multiple test users in the database.
 *
 * @param dataSource - TypeORM DataSource
 * @param users - Array of user definitions
 * @param companyId - Company ID to associate with users
 * @returns Map of username to seeded user data
 */
export async function seedTestUsers(
  dataSource: DataSource,
  users: TestUserDefinition[],
  companyId: string,
): Promise<Map<string, SeededUser>> {
  const seededUsers = new Map<string, SeededUser>();

  for (const user of users) {
    const seeded = await seedTestUser(dataSource, user, companyId);
    seededUsers.set(user.username, seeded);
  }

  return seededUsers;
}

/**
 * Create a test client for a user.
 *
 * @param dataSource - TypeORM DataSource
 * @param userId - User ID to link the client to
 * @param name - Client name (optional)
 * @returns The seeded client data
 */
export async function seedTestClient(
  dataSource: DataSource,
  userId: string,
  name?: string,
): Promise<SeededClient> {
  const id = generateTestId(EntityTypes.CLIENT);

  await dataSource.query(
    `INSERT INTO "clients" (id, name, user_id, status, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, NOW(), $5, NOW())`,
    [id, name || 'Test Client', userId, 'active', 'system'],
  );

  return { id, userId, name };
}

/**
 * Create a client-account link (many-to-many relationship).
 *
 * @param dataSource - TypeORM DataSource
 * @param clientId - Client ID
 * @param accountId - Account ID
 * @param options - Optional approve mode and priority
 * @returns The client account link ID
 */
export async function seedClientAccount(
  dataSource: DataSource,
  clientId: string,
  accountId: string,
  options: { approveMode?: string; priority?: number } = {},
): Promise<string> {
  const { approveMode = 'Single', priority = 1 } = options;
  const id = generateTestId(EntityTypes.CLIENT_ACCOUNT);

  await dataSource.query(
    `INSERT INTO "client_accounts" (id, client_id, account_id, approve_mode, priority, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW(), $6, NOW())`,
    [id, clientId, accountId, approveMode, priority, 'system'],
  );

  return id;
}

/**
 * Login a user and get their access token.
 *
 * @param app - NestJS application instance
 * @param username - Username
 * @param password - Password
 * @returns The access token
 */
export async function loginAndGetToken(
  app: INestApplication,
  username: string,
  password: string,
): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ username, password });

  return response.body.token;
}

/**
 * Login multiple users and get their tokens.
 *
 * @param app - NestJS application instance
 * @param users - Array of user definitions to login
 * @returns Map of username to access token
 */
export async function loginUsers(
  app: INestApplication,
  users: TestUserDefinition[],
): Promise<Map<string, string>> {
  const tokens = new Map<string, string>();

  for (const user of users) {
    const token = await loginAndGetToken(app, user.username, user.password);
    tokens.set(user.username, token);
  }

  return tokens;
}

/**
 * Options for base test data setup
 */
export interface BaseTestDataOptions {
  companyName?: string;
  accountGroupName?: string;
  accountGroupOptions?: { category?: string; tradeSource?: string };
  createClientsForRoles?: string[];
}

/**
 * Set up base test data including company, account group, roles, and users.
 * This is the main entry point for test data setup.
 *
 * @param dataSource - TypeORM DataSource
 * @param users - Array of user definitions to create
 * @param options - Additional options for data setup
 * @returns The seeded test data
 */
export async function setupBaseTestData(
  dataSource: DataSource,
  users: TestUserDefinition[],
  options: BaseTestDataOptions = {},
): Promise<SeededTestData> {
  const {
    companyName = 'Test Company',
    accountGroupName = 'Test Account Group',
    accountGroupOptions = {},
    createClientsForRoles = [],
  } = options;

  // Seed roles first (required for users)
  await seedTestRoles(dataSource);

  // Create company
  const company = await seedTestCompany(dataSource, companyName);

  // Create account group
  const accountGroup = await seedTestAccountGroup(
    dataSource,
    accountGroupName,
    accountGroupOptions,
  );

  // Create users
  const seededUsers = await seedTestUsers(dataSource, users, company.id);

  // Create clients for specified roles
  const clients = new Map<string, SeededClient>();
  for (const user of users) {
    if (createClientsForRoles.includes(user.roleId)) {
      const seededUser = seededUsers.get(user.username);
      if (seededUser) {
        const client = await seedTestClient(
          dataSource,
          seededUser.id,
          `${user.firstName}'s Client`,
        );
        clients.set(user.username, client);
      }
    }
  }

  // Sync profile numbers to prevent ID conflicts
  await syncProfileNumbers(dataSource);

  return {
    company,
    accountGroup,
    users: seededUsers,
    clients,
  };
}

/**
 * Create a test account holding record.
 *
 * @param dataSource - TypeORM DataSource
 * @param accountId - Account ID
 * @param instrumentId - Instrument ID
 * @param options - Holding options (quantity, avgPrice, etc.)
 * @returns The holding ID
 */
export async function seedTestAccountHolding(
  dataSource: DataSource,
  accountId: string,
  instrumentId: string,
  options: {
    quantity?: number;
    avgPrice?: number;
    currency?: string;
  } = {},
): Promise<string> {
  const { quantity = 100, avgPrice = 10, currency = 'SGD' } = options;
  const id = generateTestId(EntityTypes.ACCOUNT_HOLDING);

  await dataSource.query(
    `INSERT INTO "account_holdings" (id, account_id, instrument_id, quantity, average_price, f_currency, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $7, NOW())`,
    [id, accountId, instrumentId, quantity, avgPrice, currency, 'system'],
  );

  return id;
}

/**
 * Create a test instrument record.
 *
 * @param dataSource - TypeORM DataSource
 * @param name - Instrument name
 * @param options - Instrument options (code, type, etc.)
 * @returns The instrument ID
 */
export async function seedTestInstrument(
  dataSource: DataSource,
  name: string = 'Test Instrument',
  options: {
    code?: string;
    type?: string;
    currency?: string;
    price?: number;
  } = {},
): Promise<string> {
  const { code, type = 'equity', currency = 'SGD', price = 10 } = options;
  const id = generateTestId(EntityTypes.INSTRUMENT);
  const instrumentCode = code || `INS-${Date.now()}`;

  await dataSource.query(
    `INSERT INTO "instruments" (id, code, name, type, currency, price, status, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), $8, NOW())`,
    [id, instrumentCode, name, type, currency, price, 'active', 'system'],
  );

  return id;
}

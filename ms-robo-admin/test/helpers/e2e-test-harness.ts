/**
 * E2E Test Harness
 * Provides a complete test setup/teardown harness to reduce boilerplate across E2E tests.
 */

import { INestApplication } from '@nestjs/common';
import { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';

import {
  createTestModuleBuilder,
  CreateTestModuleOptions,
} from '../e2e/helpers/e2e-module-factory';
import {
  configureApp,
  cleanupE2E,
  loginAndGetToken,
  createTestUser,
  createTestUsers,
  createTestCompany,
  TestUserData,
} from '../e2e/helpers/e2e-setup';
import {
  resetTestIdCounters,
  syncProfileNumbers,
  seedTestRoles,
  generateTestId,
  EntityTypes,
} from '../e2e/helpers/test-id-generator';

/**
 * Context object returned from E2E test setup.
 * Contains all necessary references for test execution and cleanup.
 */
export interface E2ETestContext {
  /** The NestJS application instance */
  app: INestApplication;
  /** The TypeORM DataSource for direct database access */
  dataSource: DataSource;
  /** The compiled testing module */
  moduleFixture: TestingModule;
}

/**
 * Options for configuring E2E test setup.
 */
export interface E2ESetupOptions extends CreateTestModuleOptions {
  /**
   * Whether to seed roles. Defaults to true.
   * Set to false if you need to test without seeded roles.
   */
  seedRoles?: boolean;

  /**
   * Whether to create a default company. Defaults to true.
   * If true, the company ID will be returned in the context.
   */
  createDefaultCompany?: boolean;

  /**
   * Custom company name for the default company.
   * Defaults to 'Test Company'.
   */
  companyName?: string;

  /**
   * Additional setup callback for custom initialization.
   * Called after standard setup but before returning context.
   */
  additionalSetup?: (ctx: E2ETestContext, companyId?: string) => Promise<void>;
}

/**
 * Extended context with optional company ID.
 */
export interface E2ETestContextWithCompany extends E2ETestContext {
  /** The default company ID if createDefaultCompany was true */
  defaultCompanyId?: string;
}

/**
 * Sets up a complete E2E test environment.
 *
 * This function handles:
 * - Resetting ID counters
 * - Creating and compiling the test module
 * - Configuring the NestJS application
 * - Seeding roles (optional)
 * - Creating a default company (optional)
 * - Running any additional setup
 *
 * @param options - Configuration options for the test setup
 * @returns A promise that resolves to the test context
 *
 * @example
 * ```typescript
 * describe('My E2E Tests', () => {
 *   let ctx: E2ETestContextWithCompany;
 *
 *   beforeAll(async () => {
 *     ctx = await setupE2ETest({
 *       featureModules: [MyModule],
 *     });
 *   });
 *
 *   afterAll(() => teardownE2ETest(ctx));
 * });
 * ```
 */
export async function setupE2ETest(
  options: E2ESetupOptions = {},
): Promise<E2ETestContextWithCompany> {
  const {
    featureModules = [],
    seedRoles = true,
    createDefaultCompany = true,
    companyName = 'Test Company',
    additionalSetup,
  } = options;

  // Reset ID counters for fresh test run
  resetTestIdCounters();

  // Create and compile the test module
  const moduleFixture = await createTestModuleBuilder({
    featureModules,
  }).compile();

  // Create and configure the application
  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();

  // Get the DataSource
  const dataSource = moduleFixture.get<DataSource>(DataSource);

  const ctx: E2ETestContextWithCompany = {
    app,
    dataSource,
    moduleFixture,
  };

  // Seed roles if requested
  if (seedRoles) {
    await seedTestRoles(dataSource);
  }

  // Create default company if requested
  if (createDefaultCompany) {
    ctx.defaultCompanyId = generateTestId(EntityTypes.COMPANY);
    await dataSource.query(
      `INSERT INTO "companies" (id, name, "created_at", "updated_at")
       VALUES ($1, $2, NOW(), NOW())`,
      [ctx.defaultCompanyId, companyName],
    );
  }

  // Run additional setup if provided
  if (additionalSetup) {
    await additionalSetup(ctx, ctx.defaultCompanyId);
  }

  return ctx;
}

/**
 * Tears down an E2E test environment.
 * Safely destroys the DataSource and closes the application.
 *
 * @param ctx - The test context to tear down
 */
export async function teardownE2ETest(ctx: E2ETestContext): Promise<void> {
  await cleanupE2E(ctx.app, ctx.dataSource);
}

/**
 * Token cache for user tokens.
 */
export interface TokenCache {
  [username: string]: string;
}

/**
 * Helper class for managing test users and authentication tokens.
 */
export class TestUserManager {
  private tokens: TokenCache = {};
  private readonly userIds: Map<string, string> = new Map();

  constructor(
    private readonly app: INestApplication,
    private readonly dataSource: DataSource,
    private readonly companyId: string,
  ) {}

  /**
   * Creates a test user and returns the user ID.
   */
  async createUser(user: TestUserData): Promise<string> {
    const userId = await createTestUser(this.dataSource, user, this.companyId);
    this.userIds.set(user.username, userId);
    return userId;
  }

  /**
   * Creates multiple test users.
   */
  async createUsers(users: TestUserData[]): Promise<Map<string, string>> {
    const ids = await createTestUsers(this.dataSource, users, this.companyId);
    ids.forEach((id, username) => this.userIds.set(username, id));
    return ids;
  }

  /**
   * Gets the user ID for a username.
   */
  getUserId(username: string): string | undefined {
    return this.userIds.get(username);
  }

  /**
   * Logs in a user and caches the token.
   */
  async login(username: string, password: string): Promise<string> {
    const token = await loginAndGetToken(this.app, username, password);
    this.tokens[username] = token;
    return token;
  }

  /**
   * Gets a cached token for a username.
   */
  getToken(username: string): string | undefined {
    return this.tokens[username];
  }

  /**
   * Clears all cached tokens.
   */
  clearTokens(): void {
    this.tokens = {};
  }
}

/**
 * Creates a TestUserManager for managing test users.
 */
export function createUserManager(
  ctx: E2ETestContextWithCompany,
): TestUserManager {
  if (!ctx.defaultCompanyId) {
    throw new Error('defaultCompanyId is required for TestUserManager');
  }
  return new TestUserManager(ctx.app, ctx.dataSource, ctx.defaultCompanyId);
}

/**
 * Creates an authenticated request helper.
 * Returns a function that makes requests with the Bearer token.
 *
 * @example
 * ```typescript
 * const authRequest = createAuthRequest(app, token);
 * await authRequest.get('/api/v1/users').expect(200);
 * ```
 */
export function createAuthRequest(app: INestApplication, token: string) {
  return {
    get: (url: string) =>
      request(app.getHttpServer())
        .get(url)
        .set('Authorization', `Bearer ${token}`),
    post: (url: string) =>
      request(app.getHttpServer())
        .post(url)
        .set('Authorization', `Bearer ${token}`),
    patch: (url: string) =>
      request(app.getHttpServer())
        .patch(url)
        .set('Authorization', `Bearer ${token}`),
    put: (url: string) =>
      request(app.getHttpServer())
        .put(url)
        .set('Authorization', `Bearer ${token}`),
    delete: (url: string) =>
      request(app.getHttpServer())
        .delete(url)
        .set('Authorization', `Bearer ${token}`),
  };
}

// Re-export commonly used functions and types for convenience
export {
  loginAndGetToken,
  createTestUser,
  createTestUsers,
  createTestCompany,
  TestUserData,
  syncProfileNumbers,
  generateTestId,
  EntityTypes,
};

/**
 * Controller Test Utilities
 * Provides common setup patterns for controller unit tests.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Type } from '@nestjs/common';
import { TEST_PASSWORDS } from '../fixtures/test-credentials';

/**
 * Mock CommandBus interface for type safety.
 */
export interface MockCommandBus {
  execute: jest.Mock;
}

/**
 * Mock QueryBus interface for type safety.
 */
export interface MockQueryBus {
  execute: jest.Mock;
}

/**
 * Creates a mock bus object with a jest mock execute function.
 * Used internally by createMockCommandBus and createMockQueryBus.
 */
function createMockBus(): { execute: jest.Mock } {
  return {
    execute: jest.fn(),
  };
}

/**
 * Creates a mock CommandBus with a jest mock execute function.
 */
export function createMockCommandBus(): MockCommandBus {
  return createMockBus();
}

/**
 * Creates a mock QueryBus with a jest mock execute function.
 */
export function createMockQueryBus(): MockQueryBus {
  return createMockBus();
}

/**
 * Result of setting up a controller test.
 */
export interface ControllerTestSetup<T> {
  /** The controller instance */
  controller: T;
  /** The mock CommandBus */
  commandBus: jest.Mocked<CommandBus>;
  /** The mock QueryBus */
  queryBus: jest.Mocked<QueryBus>;
  /** The compiled testing module */
  module: TestingModule;
}

/**
 * Options for setting up a controller test.
 */
export interface ControllerTestOptions {
  /**
   * Additional providers to include in the test module.
   * Useful for controllers that depend on services other than CommandBus/QueryBus.
   */
  additionalProviders?: any[];
}

/**
 * Sets up a controller test with mocked CommandBus and QueryBus.
 *
 * This is the standard setup for CQRS-based controller tests.
 * The returned object contains the controller instance and mocked buses.
 *
 * @param controllerClass - The controller class to test
 * @param options - Optional configuration
 * @returns A promise that resolves to the test setup
 *
 * @example
 * ```typescript
 * describe('UsersController', () => {
 *   let setup: ControllerTestSetup<UsersController>;
 *
 *   beforeEach(async () => {
 *     setup = await setupControllerTest(UsersController);
 *   });
 *
 *   afterEach(() => jest.clearAllMocks());
 *
 *   it('should create user', async () => {
 *     setup.commandBus.execute.mockResolvedValue({ user: mockUser });
 *     const result = await setup.controller.create(dto);
 *     expect(setup.commandBus.execute).toHaveBeenCalled();
 *   });
 * });
 * ```
 */
export async function setupControllerTest<T>(
  controllerClass: Type<T>,
  options: ControllerTestOptions = {},
): Promise<ControllerTestSetup<T>> {
  const { additionalProviders = [] } = options;

  const module = await Test.createTestingModule({
    controllers: [controllerClass],
    providers: [
      {
        provide: CommandBus,
        useValue: createMockCommandBus(),
      },
      {
        provide: QueryBus,
        useValue: createMockQueryBus(),
      },
      ...additionalProviders,
    ],
  }).compile();

  return {
    controller: module.get<T>(controllerClass),
    commandBus: module.get(CommandBus),
    queryBus: module.get(QueryBus),
    module,
  };
}

/**
 * Creates a simple afterEach cleanup function.
 * Clears all jest mocks after each test.
 */
export function createCleanupHook(): () => void {
  return () => {
    jest.clearAllMocks();
  };
}

/**
 * Helper to create a mock user object for controller tests.
 */
export interface MockUserOptions {
  id?: string;
  username?: string;
  password?: string;
  roleId?: string;
  companyId?: string;
  firstName?: string;
  lastName?: string;
  contactId?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}

/**
 * Creates a mock user object for testing.
 * All fields have sensible defaults that can be overridden.
 */
export function createMockUser(options: MockUserOptions = {}) {
  const now = new Date();
  return {
    id: options.id ?? 'USR-00000001',
    username: options.username ?? 'testuser',
    password: options.password ?? TEST_PASSWORDS.HASHED,
    roleId: options.roleId ?? 'ROLE-001',
    companyId: options.companyId ?? 'COMP-001',
    firstName: options.firstName ?? 'Test',
    lastName: options.lastName ?? 'User',
    contactId: options.contactId ?? null,
    createdAt: options.createdAt ?? now,
    updatedAt: options.updatedAt ?? now,
    deletedAt: options.deletedAt,
    get fullName() {
      return `${this.firstName} ${this.lastName}`;
    },
    isDeleted() {
      return !!this.deletedAt;
    },
  };
}

/**
 * Mock agent info for user relations.
 */
export interface MockAgentInfo {
  id: string;
  name: string | null;
  shortName?: string | null;
  nric?: string | null;
  tradeGroup?: string | null;
  tradeSource: string;
  branchId: string;
}

/**
 * Mock client info for user relations.
 */
export interface MockClientInfo {
  id: string;
  name: string | null;
  shortName?: string | null;
  nric?: string | null;
  gender?: string | null;
  dateOfBirth?: Date | null;
  status: string;
}

/**
 * Mock account info for user relations.
 */
export interface MockAccountInfo {
  id: string;
  name: string | null;
  accountGroupId: string;
  status: string;
}

/**
 * Creates a mock UserWithRelations object for testing.
 */
export function createMockUserWithRelations(
  userOptions: MockUserOptions = {},
  relations: {
    agent?: MockAgentInfo | null;
    client?: MockClientInfo | null;
    account?: MockAccountInfo | null;
  } = {},
) {
  return {
    user: createMockUser(userOptions),
    agent: relations.agent ?? null,
    client: relations.client ?? null,
    account: relations.account ?? null,
  };
}

/**
 * Creates a mock HTTP response object for export/download endpoints.
 * Provides common express Response methods as jest mocks.
 */
export function createMockResponse(): Record<string, jest.Mock> {
  const res: Record<string, jest.Mock> = {
    setHeader: jest.fn().mockReturnThis(),
    header: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    end: jest.fn().mockReturnThis(),
    write: jest.fn().mockReturnThis(),
    type: jest.fn().mockReturnThis(),
  };
  return res;
}

/**
 * Creates a lightweight mock HTTP request for controller specs.
 * Provides common express Request properties.
 */
export function createMockRequest(
  options: { user?: Record<string, unknown>; ip?: string } = {},
): { user: Record<string, unknown>; ip: string } {
  return {
    user: options.user ?? { id: 'USR-00000001', username: 'testuser' },
    ip: options.ip ?? '127.0.0.1',
  };
}

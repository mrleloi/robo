/**
 * Guard Test Utilities
 * Provides common mock creation patterns for guard unit tests.
 */

import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

/**
 * Options for creating a mock execution context.
 */
/**
 * Default target class for mock execution context.
 * Provides a named class instead of an anonymous empty class.
 */
class DefaultTargetClass {
  static readonly CLASS_NAME = 'DefaultTargetClass';
}

export interface MockContextOptions {
  /** User object to return from request.user */
  user?: object | null;
  /** Additional request properties */
  request?: Record<string, unknown>;
  /** Custom handler function */
  handler?: () => void;
  /** Custom class to return from getClass() */
  targetClass?: new () => object;
}

/**
 * Creates a mock ExecutionContext for guard testing.
 *
 * @param options - Configuration for the mock context
 * @returns A mocked ExecutionContext
 *
 * @example
 * ```typescript
 * // Basic usage with user
 * const context = createMockExecutionContext({ user: { id: 1, role: 'admin' } });
 *
 * // With custom request properties
 * const context = createMockExecutionContext({
 *   user: { id: 1 },
 *   request: { params: { id: '123' } },
 * });
 * ```
 */
export function createMockExecutionContext(
  options: MockContextOptions = {},
): jest.Mocked<ExecutionContext> {
  const {
    user,
    request = {},
    handler = () => {},
    targetClass = DefaultTargetClass,
  } = options;

  const mockRequest = {
    user,
    ...request,
  };

  return {
    getHandler: jest.fn().mockReturnValue(handler),
    getClass: jest.fn().mockReturnValue(targetClass),
    switchToHttp: jest.fn().mockReturnValue({
      getRequest: jest.fn().mockReturnValue(mockRequest),
      getResponse: jest.fn().mockReturnValue({}),
    }),
    getArgs: jest.fn().mockReturnValue([mockRequest, {}, null, {}]),
    getArgByIndex: jest.fn().mockImplementation((index: number) => {
      const args = [mockRequest, {}, null, {}];
      return args[index];
    }),
    getType: jest.fn().mockReturnValue('http'),
    switchToRpc: jest.fn().mockReturnValue({
      getContext: jest.fn(),
      getData: jest.fn(),
    }),
    switchToWs: jest.fn().mockReturnValue({
      getClient: jest.fn(),
      getData: jest.fn(),
    }),
  } as unknown as jest.Mocked<ExecutionContext>;
}

/**
 * Creates a mock Reflector for guard testing.
 *
 * @returns A mocked Reflector
 *
 * @example
 * ```typescript
 * const reflector = createMockReflector();
 * reflector.getAllAndOverride.mockReturnValue(['admin']);
 * ```
 */
export function createMockReflector(): jest.Mocked<Reflector> {
  return {
    get: jest.fn(),
    getAll: jest.fn(),
    getAllAndMerge: jest.fn(),
    getAllAndOverride: jest.fn(),
  } as unknown as jest.Mocked<Reflector>;
}

/**
 * Result of setting up a guard test.
 */
export interface GuardTestSetup {
  /** The mocked Reflector */
  reflector: jest.Mocked<Reflector>;
  /** Factory function to create mock execution contexts */
  createContext: (
    options?: MockContextOptions,
  ) => jest.Mocked<ExecutionContext>;
}

/**
 * Sets up common guard test dependencies.
 *
 * @returns An object containing the mock reflector and a context factory
 *
 * @example
 * ```typescript
 * describe('RolesGuard', () => {
 *   let guard: RolesGuard;
 *   let setup: GuardTestSetup;
 *
 *   beforeEach(() => {
 *     setup = setupGuardTest();
 *     guard = new RolesGuard(setup.reflector);
 *   });
 *
 *   it('should allow admin', () => {
 *     const context = setup.createContext({ user: { role: 'admin' } });
 *     setup.reflector.getAllAndOverride.mockReturnValue(['admin']);
 *     expect(guard.canActivate(context)).toBe(true);
 *   });
 * });
 * ```
 */
export function setupGuardTest(): GuardTestSetup {
  return {
    reflector: createMockReflector(),
    createContext: createMockExecutionContext,
  };
}

/**
 * Creates a mock user object for guard tests.
 */
export interface MockGuardUser {
  id: string | number;
  role?: string;
  permissions?: string[];
  [key: string]: unknown;
}

/**
 * Creates a mock user for guard testing.
 *
 * @param overrides - Properties to override the defaults
 * @returns A mock user object
 */
export function createMockGuardUser(
  overrides: Partial<MockGuardUser> = {},
): MockGuardUser {
  return {
    id: 1,
    role: 'user',
    permissions: [],
    ...overrides,
  };
}

/**
 * Helper to verify that getAllAndOverride was called with the correct metadata key.
 */
export function expectMetadataCheck(
  reflector: jest.Mocked<Reflector>,
  metadataKey: string | symbol,
  context: ExecutionContext,
): void {
  expect(reflector.getAllAndOverride).toHaveBeenCalledWith(metadataKey, [
    context.getHandler(),
    context.getClass(),
  ]);
}

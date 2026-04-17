import { TEST_IP } from './test-builder';

export interface MockRequestUser {
  id: string;
  username: string;
  sessionId: string;
  hash: string;
  roleId?: string;
  permissions: Array<{ code: string; scope: string }>;
}

export interface MockRequest {
  user: MockRequestUser;
  ip: string;
}

/**
 * Factory for creating mock HTTP request objects used in controller tests.
 * Provides consistent request mocking across all controller specs.
 *
 * @example
 * ```typescript
 * const mockRequest = RequestMockFactory.create();
 * await controller.getPortfolio('portfolio-id', mockRequest);
 *
 * // Or with custom values
 * const adminRequest = RequestMockFactory.createAdmin();
 * const clientRequest = RequestMockFactory.createClient({ userId: 'specific-user-id' });
 * ```
 */
export class RequestMockFactory {
  static create(overrides?: {
    userId?: string;
    username?: string;
    sessionId?: string;
    hash?: string;
    roleId?: string;
    ip?: string;
    permissions?: Array<{ code: string; scope: string }>;
  }): MockRequest {
    return {
      user: {
        id: overrides?.userId ?? 'test-user-id',
        username: overrides?.username ?? 'testuser',
        sessionId: overrides?.sessionId ?? 'test-session-id',
        hash: overrides?.hash ?? 'test-hash',
        roleId: overrides?.roleId ?? 'test-role-id',
        permissions: overrides?.permissions ?? [],
      },
      ip: overrides?.ip ?? TEST_IP,
    };
  }

  /**
   * Creates a mock request for admin users with full permissions.
   */
  static createAdmin(
    overrides?: Partial<Parameters<typeof RequestMockFactory.create>[0]>,
  ): MockRequest {
    return RequestMockFactory.create({
      userId: 'admin-user-id',
      username: 'admin',
      roleId: 'role-admin',
      permissions: [{ code: '*:*', scope: 'global' }],
      ...overrides,
    });
  }

  /**
   * Creates a mock request for client users with limited permissions.
   */
  static createClient(
    overrides?: Partial<Parameters<typeof RequestMockFactory.create>[0]>,
  ): MockRequest {
    return RequestMockFactory.create({
      userId: 'client-user-id',
      username: 'client',
      roleId: 'role-client',
      permissions: [
        { code: 'portfolio:read', scope: 'own' },
        { code: 'account:read', scope: 'own' },
        { code: 'withdraw-request:create', scope: 'own' },
        { code: 'funding-request:create', scope: 'own' },
      ],
      ...overrides,
    });
  }

  /**
   * Creates a mock request for agent users.
   */
  static createAgent(
    overrides?: Partial<Parameters<typeof RequestMockFactory.create>[0]>,
  ): MockRequest {
    return RequestMockFactory.create({
      userId: 'agent-user-id',
      username: 'agent',
      roleId: 'role-agent',
      permissions: [
        { code: 'portfolio:read', scope: 'company' },
        { code: 'account:read', scope: 'company' },
        { code: 'withdraw-request:approve', scope: 'company' },
        { code: 'funding-request:approve', scope: 'company' },
      ],
      ...overrides,
    });
  }

  /**
   * Creates a mock request with specific permissions.
   */
  static withPermissions(
    permissions: Array<{ code: string; scope: string }>,
    overrides?: Partial<Parameters<typeof RequestMockFactory.create>[0]>,
  ): MockRequest {
    return RequestMockFactory.create({
      permissions,
      ...overrides,
    });
  }
}

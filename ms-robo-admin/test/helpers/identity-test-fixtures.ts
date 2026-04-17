/**
 * Identity Test Fixtures
 * Shared mock data for identity-related handler tests (login, refresh-token, etc.).
 */

import { User } from '@core/domain/identity/entities/user.entity';
import { Session } from '@core/domain/identity/entities/session.entity';

export function createMockUserFixture() {
  return User.reconstitute({
    id: 'USR-00000001',
    username: 'testuser',
    password: 'hashedPassword123', // NOSONAR
    keycloakSubjectId: null,
    roleId: 'ROLE-00000001',
    firstName: 'Test',
    lastName: 'User',
    companyId: 'COMP-00000001',
    contactId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export function createMockSessionFixture(
  user: User,
  hash = 'session-hash-123',
) {
  return Session.reconstitute({
    id: 'SESSION-00000001',
    user,
    hash,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export function createMockUserWithRelationsFixture(user: User) {
  return {
    user,
    agent: null,
    client: null,
    account: null,
  };
}

export const mockRoleWithPermissions = {
  id: 'ROLE-00000001',
  name: 'Admin',
  permissions: [
    { permissionCode: 'users:read', scope: 'global' as const },
    { permissionCode: 'users:write', scope: 'company' as const },
  ],
};

export const mockAccessTokenResult = {
  token: 'access-token-123',
  tokenExpires: Date.now() + 3600000,
};

export const mockRefreshTokenResult = {
  refreshToken: 'refresh-token-123',
};

export const mockUserWithAgentRelations = {
  id: 'AGENT-00000001',
  name: 'Test Agent',
  shortName: 'TA',
  tradeSource: 'DIRECT',
  branchId: 'BRANCH-00000001',
};

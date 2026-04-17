import { ForbiddenException } from '@nestjs/common';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { PERMISSIONS_KEY } from '@presentation/http/shared/decorators/require-permission.decorator';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';
import { setupGuardTest, createMockExecutionContext } from '@test/helpers';

describe('PermissionGuard', () => {
  let guard: PermissionGuard;
  let reflector: jest.Mocked<import('@nestjs/core').Reflector>;

  const createUserWithPermissions = (
    permissions: Array<{ code: string; scope: PermissionScope }>,
    overrides: Partial<{
      id: number;
      role: string;
      roleId: string;
      sessionId: number;
      companyId: string;
      branchId: string;
    }> = {},
  ) => ({
    id: 1,
    role: 'admin',
    roleId: 'ROLE-001',
    sessionId: 1,
    permissions,
    ...overrides,
  });

  beforeEach(() => {
    const setup = setupGuardTest();
    reflector = setup.reflector;
    guard = new PermissionGuard(reflector);
  });

  describe('canActivate - no permissions required', () => {
    it('should return true when no permissions are required', () => {
      // Arrange
      const context = createMockExecutionContext({ user: { id: 1 } });
      reflector.getAllAndOverride.mockReturnValue(null);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should return true when permissions array is empty', () => {
      // Arrange
      const context = createMockExecutionContext({ user: { id: 1 } });
      reflector.getAllAndOverride.mockReturnValue([]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - authentication checks', () => {
    it('should throw ForbiddenException when user is not authenticated', () => {
      // Arrange
      const context = createMockExecutionContext();
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      expect(() => guard.canActivate(context)).toThrow(
        'Authentication required',
      );
    });

    it('should throw ForbiddenException when user is null', () => {
      // Arrange
      const context = createMockExecutionContext({ user: null });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });

  describe('canActivate - exact permission matching', () => {
    it('should return true for exact permission match', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should throw ForbiddenException when user lacks required permission', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:write', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      expect(() => guard.canActivate(context)).toThrow(
        'Insufficient permissions. Required: users:write',
      );
    });

    it('should return true if user has any of multiple required permissions', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'accounts:read', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
        { code: 'accounts:read', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - scope hierarchy', () => {
    it('should allow global scope to satisfy all scope requirements', () => {
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'global' },
      ]);

      const scopes: PermissionScope[] = ['global', 'company', 'branch', 'own'];

      for (const requiredScope of scopes) {
        const context = createMockExecutionContext({ user });
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: requiredScope },
        ]);

        expect(guard.canActivate(context)).toBe(true);
      }
    });

    it('should allow company scope to satisfy company, branch, and own requirements', () => {
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'company' },
      ]);

      const validScopes: PermissionScope[] = ['company', 'branch', 'own'];

      for (const requiredScope of validScopes) {
        const context = createMockExecutionContext({ user });
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: requiredScope },
        ]);

        expect(guard.canActivate(context)).toBe(true);
      }
    });

    it('should not allow company scope to satisfy global requirement', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'company' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should allow branch scope to satisfy branch and own requirements', () => {
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'branch' },
      ]);

      const validScopes: PermissionScope[] = ['branch', 'own'];

      for (const requiredScope of validScopes) {
        const context = createMockExecutionContext({ user });
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: requiredScope },
        ]);

        expect(guard.canActivate(context)).toBe(true);
      }
    });

    it('should not allow branch scope to satisfy company or global requirements', () => {
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'branch' },
      ]);

      const invalidScopes: PermissionScope[] = ['company', 'global'];

      for (const requiredScope of invalidScopes) {
        const context = createMockExecutionContext({ user });
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: requiredScope },
        ]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      }
    });

    it('should allow own scope to satisfy only own requirement', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'own' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'own' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should not allow own scope to satisfy higher requirements', () => {
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'own' },
      ]);

      const invalidScopes: PermissionScope[] = ['branch', 'company', 'global'];

      for (const requiredScope of invalidScopes) {
        const context = createMockExecutionContext({ user });
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: requiredScope },
        ]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      }
    });
  });

  describe('canActivate - wildcard permissions', () => {
    it('should allow super admin wildcard (*:*) to access any resource', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: '*:*', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow wildcard resource (*:action) to match any resource with that action', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: '*:read', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow manage action to include all actions on the resource', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:manage', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow manage action for write operations', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:manage', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:write', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow manage action for delete operations', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'accounts:manage', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'accounts:delete', scope: 'global' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should not allow manage on one resource to access another resource', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:manage', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'accounts:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });

  describe('canActivate - combined scope and permission checks', () => {
    it('should require both permission code and scope to match', () => {
      // Arrange - user has the permission but with lower scope
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'branch' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should succeed with multiple permissions where one matches', () => {
      // Arrange
      const user = createUserWithPermissions([
        { code: 'users:read', scope: 'own' },
        { code: 'accounts:read', scope: 'global' },
      ]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'accounts:read', scope: 'company' },
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - user with empty permissions', () => {
    it('should throw ForbiddenException when user has no permissions', () => {
      // Arrange
      const user = createUserWithPermissions([]);
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when user.permissions is undefined', () => {
      // Arrange
      const user = { id: 1, role: 'admin', sessionId: 1 }; // no permissions field
      const context = createMockExecutionContext({ user });
      reflector.getAllAndOverride.mockReturnValue([
        { code: 'users:read', scope: 'global' },
      ]);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });

  describe('metadata extraction', () => {
    it('should check both handler and class for permissions metadata', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, permissions: [] },
      });
      reflector.getAllAndOverride.mockReturnValue(null);

      // Act
      guard.canActivate(context);

      // Assert
      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
        PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      );
    });
  });
});

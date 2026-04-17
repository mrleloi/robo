import { ForbiddenException } from '@nestjs/common';
import { AdminOnlyGuard } from '@presentation/http/shared/guards/admin-only.guard';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { IS_PUBLIC_KEY } from '@presentation/http/shared/decorators';
import { setupGuardTest, createMockExecutionContext } from '@test/helpers';

describe('AdminOnlyGuard', () => {
  let guard: AdminOnlyGuard;
  let reflector: jest.Mocked<import('@nestjs/core').Reflector>;

  beforeEach(() => {
    const setup = setupGuardTest();
    reflector = setup.reflector;
    guard = new AdminOnlyGuard(reflector);
  });

  describe('canActivate - public routes', () => {
    it('should return true for public routes', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.User },
      });
      reflector.getAllAndOverride.mockReturnValue(true);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
    });

    it('should bypass role check for public routes even for regular users', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.User },
      });
      reflector.getAllAndOverride.mockReturnValue(true);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - no user', () => {
    it('should return true when user is not present (deferred to JwtAuthGuard)', () => {
      // Arrange
      const context = createMockExecutionContext();
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should return true when user is null (deferred to JwtAuthGuard)', () => {
      // Arrange
      const context = createMockExecutionContext({ user: null });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - admin roles', () => {
    const adminRoles = [
      RoleEnum.TradingRepresentative,
      RoleEnum.Staff,
      RoleEnum.BackOfficeUser,
      RoleEnum.SystemAdministrator,
    ];

    it.each(adminRoles)('should allow %s role to access', (role) => {
      // Arrange
      const context = createMockExecutionContext({ user: { id: 1, role } });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow SystemAdministrator to access', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.SystemAdministrator },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow BackOfficeUser to access', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.BackOfficeUser },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow Staff to access', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.Staff },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow TradingRepresentative to access', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.TradingRepresentative },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - non-admin roles', () => {
    it('should throw ForbiddenException for regular User role', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.User },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      expect(() => guard.canActivate(context)).toThrow(
        'This API is for admin users only. Client users should use the client API.',
      );
    });

    it('should throw ForbiddenException with informative message', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.User },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act & Assert
      try {
        guard.canActivate(context);
        fail('Expected ForbiddenException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(ForbiddenException);
        expect((error as ForbiddenException).message).toContain(
          'admin users only',
        );
        expect((error as ForbiddenException).message).toContain('client API');
      }
    });
  });

  describe('canActivate - edge cases', () => {
    it('should handle user with unknown role', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: 'unknown-role' },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should handle user with undefined role', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: undefined },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should handle user with empty string role', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: '' },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });

  describe('metadata extraction', () => {
    it('should check both handler and class for public metadata', () => {
      // Arrange
      const context = createMockExecutionContext({
        user: { id: 1, role: RoleEnum.SystemAdministrator },
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      // Act
      guard.canActivate(context);

      // Assert
      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
    });
  });
});

import { RolesGuard } from '@presentation/http/shared/guards/roles.guard';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { ROLES_KEY } from '@presentation/http/shared/decorators/roles.decorator';
import {
  setupGuardTest,
  GuardTestSetup,
  expectMetadataCheck,
} from '@test/helpers/guard-test-utils';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let setup: GuardTestSetup;

  beforeEach(() => {
    setup = setupGuardTest();
    guard = new RolesGuard(setup.reflector);
  });

  describe('canActivate - no roles required', () => {
    it('should return true when no roles are required', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.User },
      });
      setup.reflector.getAllAndOverride.mockReturnValue(null);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should return true when roles array is empty', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.User },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('canActivate - authentication checks', () => {
    it('should return false when user is not authenticated', () => {
      // Arrange
      const context = setup.createContext({ user: undefined });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when user is null', () => {
      // Arrange
      const context = setup.createContext({ user: null });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('canActivate - role matching', () => {
    it('should return true when user has exact required role', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.SystemAdministrator },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when user does not have required role', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.User },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(false);
    });

    it('should return true if user has any of multiple required roles', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.Staff },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
        RoleEnum.Staff,
        RoleEnum.BackOfficeUser,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false if user has none of multiple required roles', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.User },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
        RoleEnum.Staff,
        RoleEnum.BackOfficeUser,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('canActivate - all role types', () => {
    const allRoles = Object.values(RoleEnum);

    it.each(allRoles)('should correctly validate %s role', (role) => {
      // Arrange
      const context = setup.createContext({ user: { id: 1, role } });
      setup.reflector.getAllAndOverride.mockReturnValue([role]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow TradingRepresentative to access TradingRepresentative routes', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.TradingRepresentative },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.TradingRepresentative,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should allow BackOfficeUser to access BackOfficeUser routes', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.BackOfficeUser },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.BackOfficeUser,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('metadata extraction', () => {
    it('should check both handler and class for roles metadata', () => {
      // Arrange
      const context = setup.createContext({
        user: { id: 1, role: RoleEnum.User },
      });
      setup.reflector.getAllAndOverride.mockReturnValue(null);

      // Act
      guard.canActivate(context);

      // Assert
      expectMetadataCheck(setup.reflector, ROLES_KEY, context);
    });
  });

  describe('edge cases', () => {
    it('should handle user with role property as string value', () => {
      // Arrange - simulating JWT payload where role is a string
      const context = setup.createContext({
        user: { id: 1, role: 'system-administrator' },
      });
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    it('should not match partial role strings', () => {
      // Arrange
      const context = setup.createContext({ user: { id: 1, role: 'admin' } }); // not a valid role
      setup.reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(false);
    });
  });
});

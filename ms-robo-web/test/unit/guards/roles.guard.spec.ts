import { RolesGuard } from '@presentation/http/shared/guards/roles.guard';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '@infrastructure/persistence/entities/enums/role.enum';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    guard = new RolesGuard(reflector);
  });

  const createMockExecutionContext = (user?: any): ExecutionContext => {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user }),
        getResponse: jest.fn().mockReturnValue({}),
      }),
      getType: jest.fn().mockReturnValue('http'),
      getArgs: jest.fn(),
      getArgByIndex: jest.fn(),
      switchToRpc: jest.fn(),
      switchToWs: jest.fn(),
    } as unknown as ExecutionContext;
  };

  describe('canActivate', () => {
    it('should return true when no roles are required', () => {
      const context = createMockExecutionContext({ role: RoleEnum.User });
      reflector.getAllAndOverride.mockReturnValue(undefined);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should return true when roles array is empty', () => {
      const context = createMockExecutionContext({ role: RoleEnum.User });
      reflector.getAllAndOverride.mockReturnValue([]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should return true when user has required role', () => {
      const context = createMockExecutionContext({
        role: RoleEnum.SystemAdministrator,
      });
      reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should return true when user has one of multiple required roles', () => {
      const context = createMockExecutionContext({ role: RoleEnum.User });
      reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
        RoleEnum.User,
      ]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should return false when user does not have required role', () => {
      const context = createMockExecutionContext({ role: RoleEnum.User });
      reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should return false when user has no role', () => {
      const context = createMockExecutionContext({ role: undefined });
      reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should return false when no user in request', () => {
      const context = createMockExecutionContext(undefined);
      reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.SystemAdministrator,
      ]);

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should use correct keys for reflector lookup', () => {
      const context = createMockExecutionContext({ role: RoleEnum.User });
      reflector.getAllAndOverride.mockReturnValue(undefined);

      guard.canActivate(context);

      expect(reflector.getAllAndOverride).toHaveBeenCalledWith('roles', [
        context.getHandler(),
        context.getClass(),
      ]);
    });

    it('should match role as string value', () => {
      const context = createMockExecutionContext({ role: 'user' });
      reflector.getAllAndOverride.mockReturnValue([RoleEnum.User]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should handle Staff role', () => {
      const context = createMockExecutionContext({ role: RoleEnum.Staff });
      reflector.getAllAndOverride.mockReturnValue([RoleEnum.Staff]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should handle TradingRepresentative role', () => {
      const context = createMockExecutionContext({
        role: RoleEnum.TradingRepresentative,
      });
      reflector.getAllAndOverride.mockReturnValue([
        RoleEnum.TradingRepresentative,
      ]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should handle BackOfficeUser role', () => {
      const context = createMockExecutionContext({
        role: RoleEnum.BackOfficeUser,
      });
      reflector.getAllAndOverride.mockReturnValue([RoleEnum.BackOfficeUser]);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });
  });
});

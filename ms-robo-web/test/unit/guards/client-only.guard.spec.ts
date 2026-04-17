import { ClientOnlyGuard } from '@presentation/http/shared/guards/client-only.guard';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';

describe('ClientOnlyGuard', () => {
  let guard: ClientOnlyGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    guard = new ClientOnlyGuard(reflector);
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
    it('should return true for public routes', () => {
      const context = createMockExecutionContext({ role: RoleEnum.Staff });
      reflector.getAllAndOverride.mockReturnValue(true);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should return true for user with User role', () => {
      const context = createMockExecutionContext({ role: RoleEnum.User });
      reflector.getAllAndOverride.mockReturnValue(false);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException for Staff role', () => {
      const context = createMockExecutionContext({ role: RoleEnum.Staff });
      reflector.getAllAndOverride.mockReturnValue(false);

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException for SystemAdministrator role', () => {
      const context = createMockExecutionContext({
        role: RoleEnum.SystemAdministrator,
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should return true for TradingRepresentative role', () => {
      const context = createMockExecutionContext({
        role: RoleEnum.TradingRepresentative,
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException for BackOfficeUser role', () => {
      const context = createMockExecutionContext({
        role: RoleEnum.BackOfficeUser,
      });
      reflector.getAllAndOverride.mockReturnValue(false);

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should return true when no user in request', () => {
      // Guard allows pass when no user (JwtAuthGuard handles auth)
      const context = createMockExecutionContext(undefined);
      reflector.getAllAndOverride.mockReturnValue(false);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException with proper message', () => {
      const context = createMockExecutionContext({ role: RoleEnum.Staff });
      reflector.getAllAndOverride.mockReturnValue(false);

      expect(() => guard.canActivate(context)).toThrow(
        'This API is for client users only. Admin users should use the admin API.',
      );
    });

    it('should correctly access request from execution context', () => {
      const user = { role: RoleEnum.User, id: 'user-123' };
      const context = createMockExecutionContext(user);
      reflector.getAllAndOverride.mockReturnValue(false);

      const result = guard.canActivate(context);

      expect(result).toBe(true);
      expect(context.switchToHttp).toHaveBeenCalled();
    });

    it('should check IS_PUBLIC_KEY decorator', () => {
      const context = createMockExecutionContext({ role: RoleEnum.Staff });
      reflector.getAllAndOverride.mockReturnValue(true);

      guard.canActivate(context);

      expect(reflector.getAllAndOverride).toHaveBeenCalledWith('isPublic', [
        context.getHandler(),
        context.getClass(),
      ]);
    });
  });
});

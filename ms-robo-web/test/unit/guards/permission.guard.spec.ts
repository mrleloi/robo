import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

describe('PermissionGuard', () => {
  let guard: PermissionGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    guard = new PermissionGuard(reflector);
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
    describe('no permissions required', () => {
      it('should return true when no permissions are required', () => {
        const context = createMockExecutionContext({ id: 1 });
        reflector.getAllAndOverride.mockReturnValue(undefined);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should return true when permissions array is empty', () => {
        const context = createMockExecutionContext({ id: 1 });
        reflector.getAllAndOverride.mockReturnValue([]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });
    });

    describe('authentication required', () => {
      it('should throw ForbiddenException when no user in request', () => {
        const context = createMockExecutionContext(undefined);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
        expect(() => guard.canActivate(context)).toThrow(
          'Authentication required',
        );
      });
    });

    describe('exact permission matching', () => {
      it('should return true for exact permission match', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:read', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should throw ForbiddenException when permission not found', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:read', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:write' }]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      });

      it('should return true when user has one of multiple required permissions', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:write', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read' },
          { code: 'users:write' },
        ]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });
    });

    describe('wildcard matching', () => {
      it('should return true for super admin wildcard (*:*)', () => {
        const user = {
          id: 1,
          permissions: [{ code: '*:*', scope: 'global' as PermissionScope }],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should return true for wildcard action (*:read)', () => {
        const user = {
          id: 1,
          permissions: [{ code: '*:read', scope: 'global' as PermissionScope }],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should not match wildcard when action is different', () => {
        const user = {
          id: 1,
          permissions: [{ code: '*:read', scope: 'global' as PermissionScope }],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:write' }]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      });
    });

    describe('manage action', () => {
      it('should return true when user has manage permission for resource', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:manage', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should return true for manage permission with write action', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:manage', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:write' }]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should not match manage for different resource', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:manage', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'accounts:read' },
        ]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      });
    });

    describe('scope hierarchy', () => {
      it('should return true when user scope is higher than required', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:read', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: 'company' },
        ]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should return true when user scope equals required scope', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:read', scope: 'company' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: 'company' },
        ]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should throw ForbiddenException when user scope is lower than required', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:read', scope: 'branch' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read', scope: 'global' },
        ]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      });

      it('should default to global scope when not specified in requirement', () => {
        const user = {
          id: 1,
          permissions: [
            { code: 'users:read', scope: 'global' as PermissionScope },
          ],
        };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        const result = guard.canActivate(context);

        expect(result).toBe(true);
      });

      it('should check all scope levels correctly', () => {
        const scopes: PermissionScope[] = [
          'global',
          'company',
          'branch',
          'own',
        ];

        scopes.forEach((userScope, userIndex) => {
          scopes.forEach((requiredScope, requiredIndex) => {
            const user = {
              id: 1,
              permissions: [{ code: 'users:read', scope: userScope }],
            };
            const context = createMockExecutionContext(user);
            reflector.getAllAndOverride.mockReturnValue([
              { code: 'users:read', scope: requiredScope },
            ]);

            if (userIndex <= requiredIndex) {
              // User scope is higher or equal (lower index = higher hierarchy)
              expect(guard.canActivate(context)).toBe(true);
            } else {
              // User scope is lower
              expect(() => guard.canActivate(context)).toThrow(
                ForbiddenException,
              );
            }
          });
        });
      });
    });

    describe('empty permissions', () => {
      it('should throw ForbiddenException when user has no permissions', () => {
        const user = { id: 1, permissions: [] };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      });

      it('should throw ForbiddenException when user permissions is undefined', () => {
        const user = { id: 1 };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([{ code: 'users:read' }]);

        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      });
    });

    describe('error messages', () => {
      it('should include required permissions in error message', () => {
        const user = { id: 1, permissions: [] };
        const context = createMockExecutionContext(user);
        reflector.getAllAndOverride.mockReturnValue([
          { code: 'users:read' },
          { code: 'users:write' },
        ]);

        expect(() => guard.canActivate(context)).toThrow(
          'Insufficient permissions. Required: users:read or users:write',
        );
      });
    });
  });
});

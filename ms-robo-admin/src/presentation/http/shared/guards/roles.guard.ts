import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * RolesGuard
 *
 * Guards routes based on user roles defined with @Roles decorator.
 * Requires authentication - user must be logged in first.
 *
 * @example
 * In your controller:
 * ```typescript
 * @UseGuards(AuthGuard('jwt'), RolesGuard)
 * @Roles(RoleEnum.SystemAdministrator)
 * @Post('admin-action')
 * async adminAction() {
 *   // Protected endpoint
 * }
 * ```
 *
 * Or globally in app.module.ts:
 * ```typescript
 * providers: [
 *   {
 *     provide: APP_GUARD,
 *     useClass: RolesGuard,
 *   },
 * ]
 * ```
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleEnum[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no roles are required, allow access
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    // User must be authenticated
    if (!user) {
      return false;
    }

    // Check if user has any of the required roles
    // user.role is now a RoleEnum string value
    const userRole = user.role;

    return requiredRoles.some((role) => role === userRole);
  }
}

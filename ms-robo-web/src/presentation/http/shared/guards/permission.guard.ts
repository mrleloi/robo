import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  PERMISSIONS_KEY,
  PermissionRequirement,
} from '../decorators/require-permission.decorator';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

/**
 * Permission info embedded in JWT payload
 */
interface JwtPermission {
  code: string;
  scope: PermissionScope;
}

/**
 * Extended JWT payload type with permissions
 */
interface UserWithPermissions {
  id: number;
  role: string;
  roleId?: string;
  permissions?: JwtPermission[];
  sessionId: number;
  companyId?: string;
  branchId?: string;
}

/**
 * Scope hierarchy levels for comparison
 */
const SCOPE_HIERARCHY: Record<PermissionScope, number> = {
  global: 4,
  company: 3,
  branch: 2,
  own: 1,
};

/**
 * PermissionGuard
 *
 * Guards routes based on user permissions defined with @RequirePermission decorator.
 * Permissions are embedded in the JWT token and checked at runtime.
 *
 * Features:
 * - Permission code matching (e.g., "users:read")
 * - Wildcard support ("*:read" matches any resource with read action)
 * - Scope hierarchy (global > company > branch > own)
 * - "manage" action includes all actions on a resource
 *
 * @example
 * In your controller:
 * ```typescript
 * @UseGuards(JwtAuthGuard, PermissionGuard)
 * @RequirePermission('users:read')
 * @Get()
 * async getUsers() {
 *   // Protected endpoint
 * }
 * ```
 *
 * Or globally in app.module.ts:
 * ```typescript
 * providers: [
 *   {
 *     provide: APP_GUARD,
 *     useClass: PermissionGuard,
 *   },
 * ]
 * ```
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionRequirement[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    // If no permissions are required, allow access
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as UserWithPermissions | undefined;

    // User must be authenticated
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Get user's permissions from JWT
    const userPermissions = user.permissions ?? [];

    // Check if user has any of the required permissions
    const hasPermission = requiredPermissions.some((required) =>
      this.checkPermission(userPermissions, required),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Insufficient permissions. Required: ${requiredPermissions.map((p) => p.code).join(' or ')}`,
      );
    }

    return true;
  }

  /**
   * Check if user has a specific permission
   */
  private checkPermission(
    userPermissions: JwtPermission[],
    required: PermissionRequirement,
  ): boolean {
    // Default to 'own' (least restrictive) when no scope specified.
    // This means: "user needs this permission at any scope level".
    const requiredScope = required.scope ?? 'own';
    const [requiredResource, requiredAction] = required.code.split(':');

    return userPermissions.some((userPerm) => {
      // Check scope hierarchy - user's scope must be >= required scope
      if (!this.scopeSatisfies(userPerm.scope, requiredScope)) {
        return false;
      }

      const [userResource, userAction] = userPerm.code.split(':');

      // Exact match
      if (userPerm.code === required.code) {
        return true;
      }

      // Super admin wildcard (*:*)
      if (userResource === '*' && userAction === '*') {
        return true;
      }

      // Manage action includes all actions on the resource
      if (userResource === requiredResource && userAction === 'manage') {
        return true;
      }

      // Wildcard resource matching (*:action)
      if (userResource === '*' && userAction === requiredAction) {
        return true;
      }

      return false;
    });
  }

  /**
   * Check if user's scope satisfies the required scope
   * A higher scope includes lower ones (global includes company, branch, own)
   */
  private scopeSatisfies(
    userScope: PermissionScope,
    requiredScope: PermissionScope,
  ): boolean {
    return SCOPE_HIERARCHY[userScope] >= SCOPE_HIERARCHY[requiredScope];
  }
}

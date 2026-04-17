import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { IS_PUBLIC_KEY } from '../decorators';
import { JwtPayloadType } from '@infrastructure/external/passport/types/jwt-payload.type';

/**
 * AdminOnlyGuard
 *
 * Global guard that restricts API access to admin/staff users only.
 * Regular client users (User role) should use robo-api instead.
 *
 * This guard is applied globally via APP_GUARD in AppModule.
 * It runs after JwtAuthGuard, so user is already authenticated.
 *
 * Public endpoints (marked with @Public()) are bypassed.
 *
 * Allowed roles:
 * - TradingRepresentative
 * - Staff
 * - BackOfficeUser
 * - SystemAdministrator
 */
@Injectable()
export class AdminOnlyGuard implements CanActivate {
  private readonly adminRoles = [
    RoleEnum.TradingRepresentative,
    RoleEnum.Staff,
    RoleEnum.BackOfficeUser,
    RoleEnum.SystemAdministrator,
  ];

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: JwtPayloadType = request.user;

    // If no user (should not happen after JwtAuthGuard), allow pass
    // This shouldn't occur in practice since JwtAuthGuard runs first
    if (!user) {
      return true;
    }

    // Only allow admin roles
    if (!this.adminRoles.includes(user.role as RoleEnum)) {
      throw new ForbiddenException(
        'This API is for admin users only. Client users should use the client API.',
      );
    }

    return true;
  }
}

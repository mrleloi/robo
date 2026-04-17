import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { IS_PUBLIC_KEY } from '../decorators';

/**
 * ClientOnlyGuard
 *
 * Global guard that restricts API access to client-facing roles only
 * (User and TradingRepresentative). Admin/Staff users should use robo-admin-api instead.
 *
 * This guard is applied globally via APP_GUARD in AppModule.
 * It runs after JwtAuthGuard, so user is already authenticated.
 *
 * Public endpoints (marked with @Public()) are bypassed.
 */
@Injectable()
export class ClientOnlyGuard implements CanActivate {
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
    const user = request.user;

    // If no user (should not happen after JwtAuthGuard), allow pass
    // This shouldn't occur in practice since JwtAuthGuard runs first
    if (!user) {
      return true;
    }

    // Only allow User and TradingRepresentative roles
    const allowedRoles = [RoleEnum.User, RoleEnum.TradingRepresentative];
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenException(
        'This API is for client users only. Admin users should use the admin API.',
      );
    }

    return true;
  }
}

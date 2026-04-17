import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';

export const ROLES_KEY = 'roles';

/**
 * Roles Decorator
 *
 * Use this decorator to protect routes based on user roles.
 * Must be used with RolesGuard.
 *
 * @example
 * ```typescript
 * @Roles(RoleEnum.SystemAdministrator)
 * @Get('admin-only')
 * async adminEndpoint() {
 *   // Only system administrators can access
 * }
 *
 * @Roles(RoleEnum.SystemAdministrator, RoleEnum.BackOfficeUser)
 * @Post('approve')
 * async approveRequest() {
 *   // System admins or back office users can access
 * }
 * ```
 */
export const Roles = (...roles: RoleEnum[]) => SetMetadata(ROLES_KEY, roles);

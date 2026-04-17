import { SetMetadata } from '@nestjs/common';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';
import { PermissionCode } from '@shared/constants/permissions';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Permission requirement for the @RequirePermission decorator
 */
export interface PermissionRequirement {
  code: PermissionCode;
  scope?: PermissionScope;
}

/**
 * RequirePermission Decorator
 *
 * Use this decorator to protect routes based on user permissions.
 * Permissions follow the format: resource:action (e.g., "users:read", "accounts:write")
 *
 * Must be used with PermissionGuard.
 *
 * @example
 * ```typescript
 * import { Permissions } from '@shared/constants/permissions';
 *
 * // Single permission - user must have this permission
 * @RequirePermission(Permissions.USERS_READ)
 * @Get()
 * async getUsers() {
 *   // Only users with 'users:read' permission can access
 * }
 *
 * // Multiple permissions - user must have ANY of these permissions
 * @RequirePermission(Permissions.ACCOUNTS_READ, Permissions.ACCOUNTS_MANAGE)
 * @Get(':id')
 * async getAccount() {
 *   // Users with 'accounts:read' OR 'accounts:manage' can access
 * }
 *
 * // With scope requirement
 * @RequirePermission({ code: Permissions.ACCOUNTS_READ, scope: 'branch' })
 * @Get()
 * async getBranchAccounts() {
 *   // User must have at least 'branch' scope for accounts:read
 * }
 * ```
 */
export function RequirePermission(
  ...permissions: (PermissionCode | PermissionRequirement)[]
): MethodDecorator & ClassDecorator {
  const normalizedPermissions: PermissionRequirement[] = permissions.map(
    (perm) => (typeof perm === 'string' ? { code: perm } : perm),
  );
  return SetMetadata(PERMISSIONS_KEY, normalizedPermissions);
}

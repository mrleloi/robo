import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

/**
 * Permission embedded in JWT token
 */
export interface JwtPermission {
  code: string;
  scope: PermissionScope;
}

export type JwtPayloadType = {
  id: string;
  role?: string;
  roleId: string;
  sessionId: string;
  permissions?: JwtPermission[];
  iat: number;
  exp: number;
};

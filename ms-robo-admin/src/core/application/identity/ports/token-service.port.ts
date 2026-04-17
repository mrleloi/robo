import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

/**
 * Permission embedded in JWT token
 */
export interface JwtPermission {
  code: string;
  scope: PermissionScope;
}

export interface AccessTokenPayload {
  id: string;
  role?: string;
  roleId: string;
  sessionId: string;
  permissions?: JwtPermission[];
}

export interface RefreshTokenPayload {
  sessionId: string;
  hash: string;
}

export interface AccessTokenResult {
  token: string;
  tokenExpires: number;
}

export interface RefreshTokenResult {
  refreshToken: string;
}

export interface TokenServicePort {
  signAccessToken(payload: AccessTokenPayload): Promise<AccessTokenResult>;
  signRefreshToken(payload: RefreshTokenPayload): Promise<RefreshTokenResult>;
}

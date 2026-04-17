import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

export interface RolePermissionResult {
  code: string;
  resource: string;
  action: string;
  scope: PermissionScope;
}

export interface RoleResult {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  isSystem: boolean;
  permissions?: RolePermissionResult[];
  createdAt: Date;
  updatedAt: Date | null;
}

export type GetRolesResult = RoleResult[];

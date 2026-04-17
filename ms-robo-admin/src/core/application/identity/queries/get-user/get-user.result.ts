import {
  UserWithRelations,
  UserAgentInfo,
  UserClientInfo,
  UserAccountInfo,
} from '../../ports/user-repository.port';

export interface UserRoleInfo {
  id: string;
  name: string;
  displayName: string;
}

export interface UserPermissionInfo {
  code: string;
  scope: string;
}

export interface GetUserResult extends UserWithRelations {
  role?: UserRoleInfo | null;
  permissions?: UserPermissionInfo[];
}

export { UserAgentInfo, UserClientInfo, UserAccountInfo };

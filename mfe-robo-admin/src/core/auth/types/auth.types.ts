export type PermissionScope = 'global' | 'company' | 'branch' | 'own';

export interface UserPermission {
  code: string;
  scope: PermissionScope;
}

export interface UserRole {
  id: string;
  name: string;
  displayName: string;
}

export interface User {
  id: string;
  username: string;
  roleId: string;
  firstName: string | null;
  lastName: string | null;
  companyId: string | null;
  contactId: string | null;
  createdAt: string;
  updatedAt: string;
  role?: UserRole;
  permissions?: UserPermission[];
  agent?: {
    id: string;
    name: string | null;
    branchId: string;
  } | null;
  client?: {
    id: string;
    name: string | null;
    status: string;
  } | null;
  account?: {
    id: string;
    name: string | null;
    accountGroupId: string;
    status: string;
  } | null;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  tokenExpires: number;
  user: User;
}

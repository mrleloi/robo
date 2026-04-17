export interface AdminUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  roleId: string;
  roleName?: string;
  companyId: string | null;
  contactId: string | null;
  status?: string;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  isSystem: boolean;
  userType: 'agent' | 'client' | 'admin';
  permissions?: RolePermission[];
}

export interface RolePermission {
  id: string;
  permissionCode: string;
  resource: string;
  action: string;
  scope: string;
}

export interface CreateUserDto {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  roleId: string;
  companyId?: string;
  department?: string;
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  roleId?: string;
  password?: string;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  role?: string;
  search?: string;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface BulkImportResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  errors: Array<{ row: number; field?: string; message: string }>;
}

export interface CreateRoleDto {
  name: string;
  displayName: string;
  description?: string;
  userType: 'agent' | 'client' | 'admin';
  permissionIds?: string[];
}

export interface UpdateRoleDto {
  displayName?: string;
  description?: string;
  permissionIds?: string[];
}

export interface ManagedClient {
  clientId: string;
  clientName: string | null;
  userId: string | null;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  status: string;
}

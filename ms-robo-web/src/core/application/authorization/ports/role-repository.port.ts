import { NullableType } from '@shared/types/nullable.type';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

import type { UserType } from '@persistence/entities/authorization/role.entity';

/**
 * Role data returned from repository
 */
export interface RoleData {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  isSystem: boolean;
  userType: UserType;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Permission data returned from repository
 */
export interface PermissionData {
  id: string;
  roleId: string;
  permissionCode: string;
  resource: string;
  action: string;
  scope: PermissionScope;
}

/**
 * Role with permissions
 */
export interface RoleWithPermissions extends RoleData {
  permissions: PermissionData[];
}

/**
 * Create role input
 */
export interface CreateRoleInput {
  id?: string;
  name: string;
  displayName: string;
  description?: string | null;
  isSystem?: boolean;
}

/**
 * Update role input
 */
export interface UpdateRoleInput {
  name?: string;
  displayName?: string;
  description?: string | null;
}

/**
 * Create permission input
 */
export interface CreatePermissionInput {
  id?: string;
  permissionCode: string;
  resource: string;
  action: string;
  scope?: PermissionScope;
}

/**
 * Role Repository Port
 *
 * Defines the interface for role persistence operations.
 * Implementations should handle data mapping between domain and persistence layers.
 */
export interface RoleRepositoryPort {
  /**
   * Find a role by ID
   */
  findById(id: string): Promise<NullableType<RoleData>>;

  /**
   * Find a role by ID with its permissions
   */
  findByIdWithPermissions(
    id: string,
  ): Promise<NullableType<RoleWithPermissions>>;

  /**
   * Find a role by name
   */
  findByName(name: string): Promise<NullableType<RoleData>>;

  /**
   * Find all roles
   */
  findAll(): Promise<RoleData[]>;

  /**
   * Find all roles with their permissions
   */
  findAllWithPermissions(): Promise<RoleWithPermissions[]>;

  /**
   * Create a new role
   */
  create(data: CreateRoleInput): Promise<RoleData>;

  /**
   * Update a role
   */
  update(id: string, data: UpdateRoleInput): Promise<RoleData>;

  /**
   * Soft delete a role
   */
  softDelete(id: string): Promise<void>;

  /**
   * Get all permissions for a role
   */
  getPermissionsForRole(roleId: string): Promise<PermissionData[]>;

  /**
   * Add a permission to a role
   */
  addPermissionToRole(
    roleId: string,
    permission: CreatePermissionInput,
  ): Promise<PermissionData>;

  /**
   * Remove a permission from a role
   */
  removePermissionFromRole(
    roleId: string,
    permissionCode: string,
  ): Promise<void>;

  /**
   * Count users assigned to a role
   */
  countUsersWithRole(roleId: string): Promise<number>;
}

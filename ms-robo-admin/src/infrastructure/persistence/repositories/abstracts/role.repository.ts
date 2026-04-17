import {
  RoleEntity,
  RolePermissionEntity,
} from '@persistence/entities/authorization';

/**
 * Abstract repository for Role entities.
 */
export abstract class RoleRepository {
  abstract findById(id: string): Promise<RoleEntity | null>;
  abstract findByIdWithPermissions(id: string): Promise<RoleEntity | null>;
  abstract findByName(name: string): Promise<RoleEntity | null>;
  abstract findAll(): Promise<RoleEntity[]>;
  abstract findAllWithPermissions(): Promise<RoleEntity[]>;
  abstract create(data: Partial<RoleEntity>): Promise<RoleEntity>;
  abstract update(id: string, data: Partial<RoleEntity>): Promise<RoleEntity>;
  abstract softDelete(id: string): Promise<void>;

  // Permission management
  abstract getPermissionsForRole(
    roleId: string,
  ): Promise<RolePermissionEntity[]>;
  abstract hasPermission(
    roleId: string,
    permissionCode: string,
  ): Promise<boolean>;
  abstract addPermissionToRole(
    roleId: string,
    permission: Partial<RolePermissionEntity>,
  ): Promise<RolePermissionEntity>;
  abstract removePermissionFromRole(
    roleId: string,
    permissionCode: string,
  ): Promise<void>;
}

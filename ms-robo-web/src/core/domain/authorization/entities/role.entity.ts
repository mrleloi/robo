import { EntityBase } from '@core/domain/shared/entity.base';
import { Permission, PermissionScope } from '../value-objects/permission.vo';

/**
 * User type categorization for role-based entity creation.
 * - agent: Creates Agent + Account (TradingRepresentative, Staff)
 * - client: Creates Client + Account (User)
 * - admin: No Agent/Client needed (BackOfficeUser, SystemAdministrator)
 */
export type UserType = 'agent' | 'client' | 'admin';

interface RoleProps {
  name: string;
  displayName: string;
  description: string | null;
  isSystem: boolean;
  userType: UserType;
  permissions: Permission[];
}

/**
 * Role Domain Entity
 *
 * Represents a role in the RBAC system. Each role contains a set of permissions
 * that define what actions users with this role can perform.
 *
 * System roles (isSystem=true) cannot be deleted or renamed.
 */
export class Role extends EntityBase<string> {
  private _name: string;
  private _displayName: string;
  private _description: string | null;
  private readonly _isSystem: boolean;
  private readonly _userType: UserType;
  private _permissions: Permission[];

  private constructor(
    id: string,
    props: RoleProps,
    createdAt?: Date,
    updatedAt?: Date,
  ) {
    super(id, createdAt, updatedAt);
    this._name = props.name;
    this._displayName = props.displayName;
    this._description = props.description;
    this._isSystem = props.isSystem;
    this._userType = props.userType;
    this._permissions = props.permissions;
  }

  // Getters
  get name(): string {
    return this._name;
  }

  get displayName(): string {
    return this._displayName;
  }

  get description(): string | null {
    return this._description;
  }

  get isSystem(): boolean {
    return this._isSystem;
  }

  get userType(): UserType {
    return this._userType;
  }

  get permissions(): ReadonlyArray<Permission> {
    return [...this._permissions];
  }

  /**
   * Creates a new Role instance
   */
  static create(
    id: string,
    name: string,
    displayName: string,
    description: string | null = null,
    isSystem = false,
    userType: UserType = 'client',
    permissions: Permission[] = [],
  ): Role {
    return new Role(id, {
      name,
      displayName,
      description,
      isSystem,
      userType,
      permissions,
    });
  }

  /**
   * Reconstitutes a Role from persistence
   */
  static reconstitute(
    id: string,
    props: RoleProps,
    createdAt: Date,
    updatedAt: Date,
  ): Role {
    return new Role(id, props, createdAt, updatedAt);
  }

  /**
   * Updates the role's display name
   */
  updateDisplayName(displayName: string): void {
    this._displayName = displayName;
    this.updatedAt = new Date();
  }

  /**
   * Updates the role's description
   */
  updateDescription(description: string | null): void {
    this._description = description;
    this.updatedAt = new Date();
  }

  /**
   * Updates the role's name (not allowed for system roles)
   */
  updateName(name: string): void {
    if (this._isSystem) {
      throw new Error('Cannot update name of system role');
    }
    this._name = name;
    this.updatedAt = new Date();
  }

  /**
   * Adds a permission to this role
   */
  addPermission(permission: Permission): void {
    const exists = this._permissions.some(
      (p) => p.code === permission.code && p.scope === permission.scope,
    );
    if (!exists) {
      this._permissions.push(permission);
      this.updatedAt = new Date();
    }
  }

  /**
   * Removes a permission from this role
   */
  removePermission(permissionCode: string): void {
    const initialLength = this._permissions.length;
    this._permissions = this._permissions.filter(
      (p) => p.code !== permissionCode,
    );
    if (this._permissions.length !== initialLength) {
      this.updatedAt = new Date();
    }
  }

  /**
   * Replaces all permissions with a new set
   */
  setPermissions(permissions: Permission[]): void {
    this._permissions = [...permissions];
    this.updatedAt = new Date();
  }

  /**
   * Checks if this role has a specific permission
   * Takes into account permission hierarchy (e.g., manage includes read/write)
   */
  hasPermission(
    requiredCode: string,
    requiredScope: PermissionScope = 'global',
  ): boolean {
    const required = Permission.create(requiredCode, requiredScope);
    return this._permissions.some((p) => p.satisfies(required));
  }

  /**
   * Checks if this role has any of the given permissions
   */
  hasAnyPermission(
    permissionCodes: string[],
    scope: PermissionScope = 'global',
  ): boolean {
    return permissionCodes.some((code) => this.hasPermission(code, scope));
  }

  /**
   * Checks if this role has all of the given permissions
   */
  hasAllPermissions(
    permissionCodes: string[],
    scope: PermissionScope = 'global',
  ): boolean {
    return permissionCodes.every((code) => this.hasPermission(code, scope));
  }

  /**
   * Gets all permission codes for this role
   */
  getPermissionCodes(): string[] {
    return this._permissions.map((p) => p.code);
  }

  /**
   * Gets permissions for a specific resource
   */
  getPermissionsForResource(resource: string): Permission[] {
    return this._permissions.filter(
      (p) => p.resource === resource || p.resource === '*',
    );
  }

  /**
   * Check if this role requires an Agent to be created.
   */
  isAgentRole(): boolean {
    return this._userType === 'agent';
  }

  /**
   * Check if this role requires a Client to be created.
   */
  isClientRole(): boolean {
    return this._userType === 'client';
  }

  /**
   * Check if this role is an admin role (no Agent/Client needed).
   */
  isAdminRole(): boolean {
    return this._userType === 'admin';
  }
}

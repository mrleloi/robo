import { ValueObject } from '@core/domain/shared/value-object.base';

export type PermissionScope = 'global' | 'company' | 'branch' | 'own';

interface PermissionProps {
  code: string;
  resource: string;
  action: string;
  scope: PermissionScope;
}

/**
 * Permission Value Object
 *
 * Represents a single permission that can be assigned to a role.
 * Permissions follow the pattern: resource:action (e.g., "users:read", "accounts:write")
 *
 * Scope hierarchy: global > company > branch > own
 * - global: Can access all resources
 * - company: Can access resources within assigned company
 * - branch: Can access resources within assigned branch
 * - own: Can only access own resources
 */
export class Permission extends ValueObject<PermissionProps> {
  private static readonly SCOPE_HIERARCHY: Record<PermissionScope, number> = {
    global: 4,
    company: 3,
    branch: 2,
    own: 1,
  };

  private constructor(props: PermissionProps) {
    super(props);
  }

  get code(): string {
    return this.props.code;
  }

  get resource(): string {
    return this.props.resource;
  }

  get action(): string {
    return this.props.action;
  }

  get scope(): PermissionScope {
    return this.props.scope;
  }

  /**
   * Creates a permission from code and scope
   * Code format: resource:action (e.g., "users:read")
   */
  static create(code: string, scope: PermissionScope = 'global'): Permission {
    const [resource, action] = code.split(':');
    if (!resource || !action) {
      throw new Error(
        `Invalid permission code format: ${code}. Expected format: resource:action`,
      );
    }

    return new Permission({
      code,
      resource,
      action,
      scope,
    });
  }

  /**
   * Creates a permission with explicit resource and action
   */
  static createFromParts(
    resource: string,
    action: string,
    scope: PermissionScope = 'global',
  ): Permission {
    return new Permission({
      code: `${resource}:${action}`,
      resource,
      action,
      scope,
    });
  }

  /**
   * Checks if this permission satisfies the required permission
   * A permission satisfies another if:
   * 1. The codes match exactly, or
   * 2. The resource matches and action is 'manage' (includes all actions), or
   * 3. The resource matches with wildcard (e.g., "*:read" matches "users:read")
   *
   * Additionally, scope must be equal or higher in hierarchy
   */
  satisfies(required: Permission): boolean {
    // Check scope hierarchy
    if (this.getScopeLevel() < required.getScopeLevel()) {
      return false;
    }

    // Exact match
    if (this.code === required.code) {
      return true;
    }

    // Manage action includes all actions on the resource
    if (this.resource === required.resource && this.action === 'manage') {
      return true;
    }

    // Wildcard resource matching
    if (this.resource === '*' && this.action === required.action) {
      return true;
    }

    // Super admin wildcard
    if (this.resource === '*' && this.action === '*') {
      return true;
    }

    return false;
  }

  /**
   * Gets the numeric level of the scope for comparison
   */
  private getScopeLevel(): number {
    return Permission.SCOPE_HIERARCHY[this.scope];
  }

  /**
   * Checks if this scope includes the target scope
   * Higher scopes include lower ones (global includes company, branch, own)
   */
  scopeIncludes(targetScope: PermissionScope): boolean {
    return this.getScopeLevel() >= Permission.SCOPE_HIERARCHY[targetScope];
  }

  toString(): string {
    return `${this.code}@${this.scope}`;
  }
}

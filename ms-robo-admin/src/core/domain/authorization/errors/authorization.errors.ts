import { DomainException } from '@shared/exceptions';

export class RoleNotFoundError extends DomainException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Role with identifier '${identifier}' not found`
        : 'Role not found',
      'ROLE_NOT_FOUND',
    );
  }
}

export class RoleNameAlreadyExistsError extends DomainException {
  constructor(name: string) {
    super(
      `Role with name '${name}' already exists`,
      'ROLE_NAME_ALREADY_EXISTS',
    );
  }
}

export class CannotModifySystemRoleError extends DomainException {
  constructor(action: string) {
    super(`Cannot ${action} a system role`, 'CANNOT_MODIFY_SYSTEM_ROLE');
  }
}

export class CannotDeleteSystemRoleError extends DomainException {
  constructor(roleName: string) {
    super(
      `Cannot delete system role '${roleName}'`,
      'CANNOT_DELETE_SYSTEM_ROLE',
    );
  }
}

export class RoleInUseError extends DomainException {
  constructor(roleId: string, userCount: number) {
    super(
      `Cannot delete role '${roleId}' because it is assigned to ${userCount} user(s)`,
      'ROLE_IN_USE',
    );
  }
}

export class PermissionNotFoundError extends DomainException {
  constructor(permissionCode: string) {
    super(`Permission '${permissionCode}' not found`, 'PERMISSION_NOT_FOUND');
  }
}

export class InvalidPermissionCodeError extends DomainException {
  constructor(code: string) {
    super(
      `Invalid permission code format: '${code}'. Expected format: resource:action`,
      'INVALID_PERMISSION_CODE',
    );
  }
}

export class InsufficientPermissionError extends DomainException {
  constructor(requiredPermission: string) {
    super(
      `Insufficient permission. Required: '${requiredPermission}'`,
      'INSUFFICIENT_PERMISSION',
    );
  }
}

export class InvalidScopeError extends DomainException {
  constructor(scope: string) {
    super(
      `Invalid permission scope: '${scope}'. Valid scopes are: global, company, branch, own`,
      'INVALID_SCOPE',
    );
  }
}

export class ScopeNotAllowedError extends DomainException {
  constructor(scope: string, reason: string) {
    super(`Scope '${scope}' is not allowed: ${reason}`, 'SCOPE_NOT_ALLOWED');
  }
}

export class PermissionAlreadyExistsError extends DomainException {
  constructor(roleId: string, permissionCode: string) {
    super(
      `Permission '${permissionCode}' already exists for role '${roleId}'`,
      'PERMISSION_ALREADY_EXISTS',
    );
  }
}

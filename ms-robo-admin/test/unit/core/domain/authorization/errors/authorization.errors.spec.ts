import {
  RoleNotFoundError,
  RoleNameAlreadyExistsError,
  CannotModifySystemRoleError,
  CannotDeleteSystemRoleError,
  RoleInUseError,
  PermissionNotFoundError,
  InvalidPermissionCodeError,
  InsufficientPermissionError,
  InvalidScopeError,
  ScopeNotAllowedError,
} from '@core/domain/authorization/errors/authorization.errors';
import { DomainException } from '@shared/exceptions';

describe('Authorization Errors', () => {
  describe('RoleNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new RoleNotFoundError('ROLE001');
      expect(error.message).toBe("Role with identifier 'ROLE001' not found");
      expect(error.code).toBe('ROLE_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error without identifier', () => {
      const error = new RoleNotFoundError();
      expect(error.message).toBe('Role not found');
    });
  });

  describe('RoleNameAlreadyExistsError', () => {
    it('should create error with role name', () => {
      const error = new RoleNameAlreadyExistsError('Admin');
      expect(error.message).toBe("Role with name 'Admin' already exists");
      expect(error.code).toBe('ROLE_NAME_ALREADY_EXISTS');
    });
  });

  describe('CannotModifySystemRoleError', () => {
    it('should create error with action', () => {
      const error = new CannotModifySystemRoleError('modify');
      expect(error.message).toBe('Cannot modify a system role');
      expect(error.code).toBe('CANNOT_MODIFY_SYSTEM_ROLE');
    });
  });

  describe('CannotDeleteSystemRoleError', () => {
    it('should create error with role name', () => {
      const error = new CannotDeleteSystemRoleError('SuperAdmin');
      expect(error.message).toBe("Cannot delete system role 'SuperAdmin'");
      expect(error.code).toBe('CANNOT_DELETE_SYSTEM_ROLE');
    });
  });

  describe('RoleInUseError', () => {
    it('should create error with role ID and user count', () => {
      const error = new RoleInUseError('ROLE001', 5);
      expect(error.message).toBe(
        "Cannot delete role 'ROLE001' because it is assigned to 5 user(s)",
      );
      expect(error.code).toBe('ROLE_IN_USE');
    });
  });

  describe('PermissionNotFoundError', () => {
    it('should create error with permission code', () => {
      const error = new PermissionNotFoundError('users:create');
      expect(error.message).toBe("Permission 'users:create' not found");
      expect(error.code).toBe('PERMISSION_NOT_FOUND');
    });
  });

  describe('InvalidPermissionCodeError', () => {
    it('should create error with invalid code', () => {
      const error = new InvalidPermissionCodeError('invalid_code');
      expect(error.message).toBe(
        "Invalid permission code format: 'invalid_code'. Expected format: resource:action",
      );
      expect(error.code).toBe('INVALID_PERMISSION_CODE');
    });
  });

  describe('InsufficientPermissionError', () => {
    it('should create error with required permission', () => {
      const error = new InsufficientPermissionError('users:delete');
      expect(error.message).toBe(
        "Insufficient permission. Required: 'users:delete'",
      );
      expect(error.code).toBe('INSUFFICIENT_PERMISSION');
    });
  });

  describe('InvalidScopeError', () => {
    it('should create error with scope', () => {
      const error = new InvalidScopeError('invalid_scope');
      expect(error.message).toBe(
        "Invalid permission scope: 'invalid_scope'. Valid scopes are: global, company, branch, own",
      );
      expect(error.code).toBe('INVALID_SCOPE');
    });
  });

  describe('ScopeNotAllowedError', () => {
    it('should create error with scope and reason', () => {
      const error = new ScopeNotAllowedError('global', 'User is not admin');
      expect(error.message).toBe(
        "Scope 'global' is not allowed: User is not admin",
      );
      expect(error.code).toBe('SCOPE_NOT_ALLOWED');
    });
  });
});

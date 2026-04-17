import { Permission } from '@core/domain/authorization/value-objects/permission.vo';

describe('Permission', () => {
  describe('create', () => {
    it('should create a permission from a valid code', () => {
      const permission = Permission.create('users:read');
      expect(permission.code).toBe('users:read');
      expect(permission.resource).toBe('users');
      expect(permission.action).toBe('read');
      expect(permission.scope).toBe('global');
    });

    it('should create a permission with a specified scope', () => {
      const permission = Permission.create('users:write', 'branch');
      expect(permission.scope).toBe('branch');
    });

    it('should throw for invalid format without colon', () => {
      expect(() => Permission.create('invalid')).toThrow(
        'Invalid permission code format: invalid. Expected format: resource:action',
      );
    });

    it('should throw for empty string', () => {
      expect(() => Permission.create('')).toThrow(
        'Invalid permission code format',
      );
    });

    it('should throw when resource is empty', () => {
      expect(() => Permission.create(':read')).toThrow(
        'Invalid permission code format',
      );
    });

    it('should throw when action is empty', () => {
      expect(() => Permission.create('users:')).toThrow(
        'Invalid permission code format',
      );
    });
  });

  describe('createFromParts', () => {
    it('should create a permission from resource and action', () => {
      const permission = Permission.createFromParts(
        'accounts',
        'delete',
        'company',
      );
      expect(permission.code).toBe('accounts:delete');
      expect(permission.resource).toBe('accounts');
      expect(permission.action).toBe('delete');
      expect(permission.scope).toBe('company');
    });

    it('should default scope to global', () => {
      const permission = Permission.createFromParts('users', 'read');
      expect(permission.scope).toBe('global');
    });
  });

  describe('satisfies', () => {
    it('should satisfy with exact code match and equal scope', () => {
      const held = Permission.create('users:read', 'global');
      const required = Permission.create('users:read', 'global');
      expect(held.satisfies(required)).toBe(true);
    });

    it('should satisfy with higher scope than required', () => {
      const held = Permission.create('users:read', 'global');
      const required = Permission.create('users:read', 'branch');
      expect(held.satisfies(required)).toBe(true);
    });

    it('should not satisfy when scope is lower than required', () => {
      const held = Permission.create('users:read', 'own');
      const required = Permission.create('users:read', 'global');
      expect(held.satisfies(required)).toBe(false);
    });

    it('should not satisfy when codes differ and no wildcard/manage', () => {
      const held = Permission.create('users:read', 'global');
      const required = Permission.create('accounts:read', 'global');
      expect(held.satisfies(required)).toBe(false);
    });

    describe('manage action', () => {
      it('should satisfy any action on the same resource', () => {
        const held = Permission.create('users:manage', 'global');
        const required = Permission.create('users:read', 'global');
        expect(held.satisfies(required)).toBe(true);
      });

      it('should satisfy write action on the same resource', () => {
        const held = Permission.create('users:manage', 'global');
        const required = Permission.create('users:write', 'global');
        expect(held.satisfies(required)).toBe(true);
      });

      it('should not satisfy a different resource', () => {
        const held = Permission.create('users:manage', 'global');
        const required = Permission.create('accounts:read', 'global');
        expect(held.satisfies(required)).toBe(false);
      });
    });

    describe('wildcard resource', () => {
      it('should satisfy any resource with matching action', () => {
        const held = Permission.create('*:read', 'global');
        const required = Permission.create('users:read', 'global');
        expect(held.satisfies(required)).toBe(true);
      });

      it('should not satisfy when actions differ', () => {
        const held = Permission.create('*:read', 'global');
        const required = Permission.create('users:write', 'global');
        expect(held.satisfies(required)).toBe(false);
      });
    });

    describe('super admin wildcard', () => {
      it('should satisfy any permission', () => {
        const held = Permission.create('*:*', 'global');
        const required = Permission.create('accounts:delete', 'global');
        expect(held.satisfies(required)).toBe(true);
      });

      it('should not satisfy if scope is insufficient', () => {
        const held = Permission.create('*:*', 'own');
        const required = Permission.create('users:read', 'global');
        expect(held.satisfies(required)).toBe(false);
      });
    });
  });

  describe('scopeIncludes', () => {
    it('global should include all scopes', () => {
      const permission = Permission.create('users:read', 'global');
      expect(permission.scopeIncludes('global')).toBe(true);
      expect(permission.scopeIncludes('company')).toBe(true);
      expect(permission.scopeIncludes('branch')).toBe(true);
      expect(permission.scopeIncludes('own')).toBe(true);
    });

    it('company should include company, branch, own but not global', () => {
      const permission = Permission.create('users:read', 'company');
      expect(permission.scopeIncludes('global')).toBe(false);
      expect(permission.scopeIncludes('company')).toBe(true);
      expect(permission.scopeIncludes('branch')).toBe(true);
      expect(permission.scopeIncludes('own')).toBe(true);
    });

    it('branch should include branch and own only', () => {
      const permission = Permission.create('users:read', 'branch');
      expect(permission.scopeIncludes('global')).toBe(false);
      expect(permission.scopeIncludes('company')).toBe(false);
      expect(permission.scopeIncludes('branch')).toBe(true);
      expect(permission.scopeIncludes('own')).toBe(true);
    });

    it('own should only include own', () => {
      const permission = Permission.create('users:read', 'own');
      expect(permission.scopeIncludes('global')).toBe(false);
      expect(permission.scopeIncludes('company')).toBe(false);
      expect(permission.scopeIncludes('branch')).toBe(false);
      expect(permission.scopeIncludes('own')).toBe(true);
    });
  });

  describe('toString', () => {
    it('should return code@scope format', () => {
      const permission = Permission.create('users:read', 'company');
      expect(permission.toString()).toBe('users:read@company');
    });
  });

  describe('equals', () => {
    it('should return true for permissions with same props', () => {
      const a = Permission.create('users:read', 'global');
      const b = Permission.create('users:read', 'global');
      expect(a.equals(b)).toBe(true);
    });

    it('should return false for permissions with different props', () => {
      const a = Permission.create('users:read', 'global');
      const b = Permission.create('users:write', 'global');
      expect(a.equals(b)).toBe(false);
    });
  });
});

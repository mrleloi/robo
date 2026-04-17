import { describe, expect, it } from 'vitest';

import { Permissions, permissionSatisfies, RoleNames } from './permissions';

describe('permissionSatisfies', () => {
  const globalPerms = [{ code: '*:*', scope: 'global' }];
  const userPerms = [{ code: 'users:read', scope: 'global' }];
  const managePerms = [{ code: 'users:manage', scope: 'global' }];
  const wildcardResource = [{ code: '*:read', scope: 'global' }];

  it('returns true when required code is empty', () => {
    expect(permissionSatisfies([], '')).toBe(true);
  });

  it('returns true for super admin *:*', () => {
    expect(permissionSatisfies(globalPerms, 'users:read')).toBe(true);
    expect(permissionSatisfies(globalPerms, 'anything:delete')).toBe(true);
  });

  it('returns true for exact match', () => {
    expect(permissionSatisfies(userPerms, 'users:read')).toBe(true);
  });

  it('returns false for non-matching permission', () => {
    expect(permissionSatisfies(userPerms, 'users:delete')).toBe(false);
  });

  it('returns true for manage permission covering same resource', () => {
    expect(permissionSatisfies(managePerms, 'users:read')).toBe(true);
    expect(permissionSatisfies(managePerms, 'users:delete')).toBe(true);
  });

  it('returns false for manage on different resource', () => {
    expect(permissionSatisfies(managePerms, 'clients:read')).toBe(false);
  });

  it('returns true for wildcard resource', () => {
    expect(permissionSatisfies(wildcardResource, 'users:read')).toBe(true);
  });

  it('returns false when no permissions', () => {
    expect(permissionSatisfies([], 'users:read')).toBe(false);
  });
});

describe('Permissions', () => {
  it('has expected permission codes', () => {
    expect(Permissions.USERS_READ).toBe('users:read');
    expect(Permissions.SUPER_ADMIN).toBe('*:*');
    expect(Permissions.CLIENTS_MANAGE).toBe('clients:manage');
  });
});

describe('RoleNames', () => {
  it('has expected role names', () => {
    expect(RoleNames.SYSTEM_ADMINISTRATOR).toBe('system-administrator');
    expect(RoleNames.USER).toBe('user');
    expect(RoleNames.TRADING_REPRESENTATIVE).toBe('trading-representative');
    expect(RoleNames.STAFF).toBe('staff');
    expect(RoleNames.BACK_OFFICE_USER).toBe('back-office-user');
  });
});

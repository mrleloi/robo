import { TestBuilder } from './test-builder';

describe('TestBuilder', () => {
  it('should create a test user entity', () => {
    const user = TestBuilder.createUser();
    expect(user).toBeDefined();
    expect(user.username).toBe('testuser');
    expect(user.firstName).toBe('Test');
    expect(user.lastName).toBe('User');
    expect(user.roleId).toBe('test-role-id');
    expect(user.companyId).toBe('test-company-id');
    expect(user.contactId).toBeNull();
  });

  it('should allow overriding user fields', () => {
    const user = TestBuilder.createUser({
      username: 'customuser',
      firstName: 'Custom',
    });
    expect(user.username).toBe('customuser');
    expect(user.firstName).toBe('Custom');
    expect(user.lastName).toBe('User');
  });

  it('should create a test role entity', () => {
    const role = TestBuilder.createRole();
    expect(role).toBeDefined();
    expect(role.id).toBe('test-role-id');
    expect(role.name).toBe('TEST_ROLE');
    expect(role.displayName).toBe('Test Role');
    expect(role.description).toBe('Test role');
    expect(role.isSystem).toBe(false);
    expect(role.userType).toBe('client');
  });

  it('should allow overriding role fields', () => {
    const role = TestBuilder.createRole({
      name: 'CUSTOM_ROLE',
      userType: 'admin',
    });
    expect(role.name).toBe('CUSTOM_ROLE');
    expect(role.userType).toBe('admin');
    expect(role.displayName).toBe('Test Role');
  });
});

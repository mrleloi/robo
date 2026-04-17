/**
 * Test User Definitions
 * Centralized user definitions for E2E tests to reduce duplication.
 */
import { TestRoleIds, TEST_PASSWORD } from './test-id-generator';

/**
 * Test user definition structure
 */
export interface TestUserDefinition {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  roleId: string;
}

/**
 * System Administrator user - full system access
 */
export const ADMIN_USER: TestUserDefinition = {
  username: 'admin',
  password: TEST_PASSWORD,
  firstName: 'System',
  lastName: 'Admin',
  roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
};

/**
 * Back Office user - can approve/reject/process requests
 */
export const BACK_OFFICE_USER: TestUserDefinition = {
  username: 'backoffice',
  password: TEST_PASSWORD,
  firstName: 'BackOffice',
  lastName: 'User',
  roleId: TestRoleIds.BACK_OFFICE_USER,
};

/**
 * Regular end user - can create and manage their own requests
 */
export const REGULAR_USER: TestUserDefinition = {
  username: 'regularuser',
  password: TEST_PASSWORD,
  firstName: 'Regular',
  lastName: 'User',
  roleId: TestRoleIds.USER,
};

/**
 * Another regular user - for testing cross-user access restrictions
 */
export const ANOTHER_USER: TestUserDefinition = {
  username: 'anotheruser',
  password: TEST_PASSWORD,
  firstName: 'Another',
  lastName: 'User',
  roleId: TestRoleIds.USER,
};

/**
 * Trading Representative user - can create admin requests and approve
 */
export const TRADER_USER: TestUserDefinition = {
  username: 'trader',
  password: TEST_PASSWORD,
  firstName: 'Trading',
  lastName: 'Rep',
  roleId: TestRoleIds.TRADING_REPRESENTATIVE,
};

/**
 * Staff user - internal staff with limited permissions
 */
export const STAFF_USER: TestUserDefinition = {
  username: 'staffuser',
  password: TEST_PASSWORD,
  firstName: 'Staff',
  lastName: 'User',
  roleId: TestRoleIds.STAFF,
};

/**
 * User for account-related tests
 */
export const ACCOUNT_USER: TestUserDefinition = {
  username: 'accountuser',
  password: TEST_PASSWORD,
  firstName: 'Account',
  lastName: 'User',
  roleId: TestRoleIds.USER,
};

/**
 * User for conservative profile tests
 */
export const CONSERVATIVE_TEST_USER: TestUserDefinition = {
  username: 'conservativetest',
  password: TEST_PASSWORD,
  firstName: 'Conservative',
  lastName: 'Test',
  roleId: TestRoleIds.USER,
};

/**
 * User for max portfolios limit tests
 */
export const MAX_PORTFOLIOS_TEST_USER: TestUserDefinition = {
  username: 'maxportfoliostest',
  password: TEST_PASSWORD,
  firstName: 'MaxPortfolios',
  lastName: 'Test',
  roleId: TestRoleIds.USER,
};

/**
 * Pre-defined user groups for common test scenarios
 */
export const USER_GROUPS = {
  /**
   * Basic user set: admin, regular user, another user
   */
  BASIC: [ADMIN_USER, REGULAR_USER, ANOTHER_USER],

  /**
   * Request approval workflow: admin, back office, regular user, another user
   */
  REQUEST_APPROVAL: [ADMIN_USER, BACK_OFFICE_USER, REGULAR_USER, ANOTHER_USER],

  /**
   * Trading workflow: admin, trader, regular user, another user
   */
  TRADING: [ADMIN_USER, TRADER_USER, REGULAR_USER, ANOTHER_USER],

  /**
   * Questionnaire tests: admin, regular user, another user, staff, trading rep
   */
  QUESTIONNAIRE: [
    ADMIN_USER,
    REGULAR_USER,
    ANOTHER_USER,
    STAFF_USER,
    TRADER_USER,
  ],

  /**
   * Authorization tests: all user types
   */
  ALL_ROLES: [
    ADMIN_USER,
    BACK_OFFICE_USER,
    REGULAR_USER,
    ANOTHER_USER,
    TRADER_USER,
    STAFF_USER,
  ],
} as const;

/**
 * Create a custom test user definition
 */
export function createTestUser(
  username: string,
  roleId: string,
  options: { firstName?: string; lastName?: string } = {},
): TestUserDefinition {
  return {
    username,
    password: TEST_PASSWORD,
    firstName: options.firstName || username,
    lastName: options.lastName || 'User',
    roleId,
  };
}

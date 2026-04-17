/**
 * Centralized Test User Definitions
 * Provides standard test user configurations for E2E tests.
 */

import { E2E_PASSWORDS } from './test-credentials';
import { TestRoleIds } from '../e2e/helpers/test-id-generator';
import type { TestUserData } from '../e2e/helpers/e2e-setup';

/**
 * Standard test users for E2E tests.
 * These can be used directly or extended for specific test needs.
 */
export const TEST_USERS = {
  /** System Administrator with full access */
  ADMIN: {
    username: 'admin',
    password: E2E_PASSWORDS.ADMIN,
    firstName: 'System',
    lastName: 'Admin',
    roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
  },

  /** Regular end user with limited access */
  REGULAR: {
    username: 'regularuser',
    password: E2E_PASSWORDS.USER,
    firstName: 'Regular',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  },

  /** Back Office User for operations tasks */
  BACK_OFFICE: {
    username: 'backoffice',
    password: E2E_PASSWORDS.BACK_OFFICE,
    firstName: 'BackOffice',
    lastName: 'User',
    roleId: TestRoleIds.BACK_OFFICE_USER,
  },

  /** Trading Representative / Sales agent */
  TRADING_REP: {
    username: 'tradingrep',
    password: E2E_PASSWORDS.TRADING,
    firstName: 'Trading',
    lastName: 'Rep',
    roleId: TestRoleIds.TRADING_REPRESENTATIVE,
  },

  /** Staff user with internal access */
  STAFF: {
    username: 'staffuser',
    password: E2E_PASSWORDS.STAFF,
    firstName: 'Staff',
    lastName: 'User',
    roleId: TestRoleIds.STAFF,
  },

  /** Basic test user (alias for REGULAR) */
  TEST: {
    username: 'testuser',
    password: E2E_PASSWORDS.TEST,
    firstName: 'Test',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  },

  /** Client user for portfolio/investment tests */
  CLIENT: {
    username: 'clientuser',
    password: E2E_PASSWORDS.CLIENT,
    firstName: 'Client',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  },

  /** Portfolio management test user */
  PORTFOLIO: {
    username: 'portfoliouser',
    password: E2E_PASSWORDS.PORTFOLIO,
    firstName: 'Portfolio',
    lastName: 'User',
    roleId: TestRoleIds.USER,
  },

  /** Trader user (alias for TRADING_REP with different name) */
  TRADER: {
    username: 'trader',
    password: E2E_PASSWORDS.TRADER,
    firstName: 'Trader',
    lastName: 'User',
    roleId: TestRoleIds.TRADING_REPRESENTATIVE,
  },

  /** User for delete operations */
  DELETE_TARGET: {
    username: 'usertodelete',
    password: E2E_PASSWORDS.DELETE,
    firstName: 'Delete',
    lastName: 'Me',
    roleId: TestRoleIds.USER,
  },

  /** User with no special permissions */
  NO_PERMISSION: {
    username: 'nopermuser',
    password: E2E_PASSWORDS.NO_PERM,
    firstName: 'No',
    lastName: 'Permission',
    roleId: TestRoleIds.USER,
  },
} as const satisfies Record<string, TestUserData>;

/**
 * Creates a copy of a test user with an optional prefix.
 * Useful for creating unique users in tests that need multiple similar users.
 *
 * @param user - The base user to copy
 * @param prefix - Optional prefix to add to username (e.g., 'test1_')
 * @param overrides - Optional field overrides
 *
 * @example
 * ```typescript
 * const user1 = createTestUserDef(TEST_USERS.REGULAR, 'test1_');
 * // { username: 'test1_regularuser', ... }
 * ```
 */
export function createTestUserDef(
  user: TestUserData,
  prefix?: string,
  overrides?: Partial<TestUserData>,
): TestUserData {
  return {
    ...user,
    username: prefix ? `${prefix}${user.username}` : user.username,
    ...overrides,
  };
}

/**
 * Gets all standard admin-level users.
 * Includes: System Administrator
 */
export function getAdminUsers(): TestUserData[] {
  return [TEST_USERS.ADMIN];
}

/**
 * Gets all standard non-admin users.
 * Includes: Regular, Back Office, Trading Rep, Staff
 */
export function getNonAdminUsers(): TestUserData[] {
  return [
    TEST_USERS.REGULAR,
    TEST_USERS.BACK_OFFICE,
    TEST_USERS.TRADING_REP,
    TEST_USERS.STAFF,
  ];
}

/**
 * Gets all standard user roles (one of each role type).
 */
export function getAllRoleUsers(): TestUserData[] {
  return [
    TEST_USERS.ADMIN,
    TEST_USERS.REGULAR,
    TEST_USERS.BACK_OFFICE,
    TEST_USERS.TRADING_REP,
    TEST_USERS.STAFF,
  ];
}

/**
 * Standard user sets for common test scenarios.
 */
export const USER_SETS = {
  /** Users for testing admin-only endpoints */
  ADMIN_ONLY: [
    TEST_USERS.ADMIN,
    TEST_USERS.REGULAR,
    TEST_USERS.BACK_OFFICE,
    TEST_USERS.TRADING_REP,
    TEST_USERS.STAFF,
  ],

  /** Users for testing questionnaire workflows */
  QUESTIONNAIRE: [TEST_USERS.ADMIN, TEST_USERS.BACK_OFFICE, TEST_USERS.REGULAR],

  /** Users for testing withdraw request workflows */
  WITHDRAW_REQUEST: [
    TEST_USERS.ADMIN,
    TEST_USERS.BACK_OFFICE,
    TEST_USERS.REGULAR,
  ],

  /** Users for testing funding request workflows */
  FUNDING_REQUEST: [
    TEST_USERS.ADMIN,
    TEST_USERS.BACK_OFFICE,
    TEST_USERS.REGULAR,
  ],

  /** Users for testing portfolio workflows */
  PORTFOLIO: [TEST_USERS.ADMIN, TEST_USERS.TRADING_REP, TEST_USERS.REGULAR],

  /** Users for testing trading workflows */
  TRADING: [TEST_USERS.ADMIN, TEST_USERS.TRADING_REP, TEST_USERS.REGULAR],
} as const;

// Export type for test user data
export type { TestUserData };

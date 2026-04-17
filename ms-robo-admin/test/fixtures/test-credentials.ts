// Centralized test credentials - these are intentionally hardcoded for testing purposes
// SonarQube: These values are test fixtures, not real credentials

/**
 * Unit test password fixtures
 * Used in handler and controller unit tests
 */
export const TEST_PASSWORDS = {
  // Mock hashed passwords (simulated bcrypt output)
  HASHED: 'hashedPassword123',
  HASHED_LOWER: 'hashedpassword',
  NEW_HASHED: 'newHashedPassword',

  // Plain text passwords for authentication tests
  PLAIN: 'password123',
  PLAIN_ALT: 'plainPassword',
  NEW: 'newpassword123',

  // Invalid/error case passwords
  INVALID_SHORT: '12345',
  WRONG: 'wrongpassword',
  EMPTY: '',
} as const;

/**
 * E2E test password fixtures
 * Used for integration tests with real auth flow
 */
export const E2E_PASSWORDS = {
  // Role-based test user passwords
  ADMIN: 'AdminPassword123!',
  BACK_OFFICE: 'BackOfficePassword123!',
  BACKOFFICE: 'BackofficePassword123!',
  STAFF: 'StaffPassword123!',
  USER: 'UserPassword123!',
  REGULAR: 'RegularPassword123!',
  TRADING: 'TradingPassword123!',
  TRADER: 'TraderPassword123!',

  // Feature-specific test user passwords
  TEST: 'TestPassword123!',
  PORTFOLIO: 'PortfolioPassword123!',
  CLIENT: 'ClientPassword123!',
  OTHER: 'OtherPassword123!',
  ANOTHER: 'AnotherPassword123!',

  // Action-specific passwords
  NEW: 'NewPassword123!',
  CREATED: 'CreatedPassword123!',
  DELETE: 'DeleteMe123!',
  NO_PERM: 'NoPermPassword123!',
  DEFAULT: 'Password123!',

  // Invalid credentials for negative tests
  SOME: 'somepassword',
  WRONG: 'wrongpassword',
  ANY: 'anypassword',
} as const;

export const TEST_USERNAMES = {
  VALID: 'testuser',
  ADMIN: 'admin',
  NEW: 'newuser',
  INVALID: '',
} as const;

export const TEST_EMAILS = {
  VALID: 'test@example.com',
  NEW: 'new@example.com',
  ADMIN: 'admin@example.com',
} as const;

export const TEST_IPS = {
  DEFAULT: '127.0.0.1',
} as const;

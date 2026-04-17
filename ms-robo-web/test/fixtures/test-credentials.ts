// Centralized test credentials - these are intentionally hardcoded for testing purposes
// SonarQube: These values are test fixtures, not real credentials

export const TEST_PASSWORDS = {
  // Mock hashed passwords (simulated bcrypt output)
  HASHED: 'hashedPassword123',
  HASHED_LOWER: 'hashedpassword',
  HASHED_PW: 'hashedpw',
  HASHED_GENERIC: 'hashed',
  HASHED_DEFAULT: 'hashed-password',
  OLD_HASHED: 'old-hashed-password',
  NEW_HASHED: 'new-hashed-password',
  EXISTING: 'existing-password',

  // Plain text passwords for authentication tests
  PLAIN: 'password123',
  WRONG: 'wrongpassword',
  NEW: 'newpassword123',
  TEST: 'testpassword',
} as const;

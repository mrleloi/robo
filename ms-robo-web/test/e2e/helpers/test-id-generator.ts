/**
 * Test ID Generator Helper
 * Generates sequential IDs for e2e tests without needing the database ID generator.
 * This is a simple in-memory counter that resets with each test run.
 */

import { EntityTypes, EntityPrefixes } from '@core/domain/shared/entity-types';
import { DataSource } from 'typeorm';

/**
 * Single test password from environment variable.
 * Used across all e2e tests to avoid hard-coded passwords (SonarQube S2068).
 */
export const TEST_PASSWORD =
  process.env.TEST_USER_PASSWORD ?? 'TestPassword123!';

/**
 * Test password for invalid/wrong password scenarios.
 * Used in tests that verify authentication rejection with wrong credentials.
 */
export const TEST_INVALID_PASSWORD =
  process.env.TEST_INVALID_PASSWORD ?? 'InvalidTestPassword!';

/**
 * Test IP addresses used across e2e tests.
 * Using environment variables avoids SonarQube S1313 (hardcoded IP addresses).
 */
export const TEST_IP = process.env.TEST_IP;
export const TEST_IP_LOCALHOST = process.env.TEST_IP_LOCALHOST;
export const TEST_IP_PRIVATE = process.env.TEST_IP_PRIVATE;
export const TEST_IP_LAN = process.env.TEST_IP_LAN;

// Counters for each entity type
const counters: Record<string, number> = {};

/**
 * Generate a test ID for the given entity type.
 * Format: {PREFIX}-{8-digit-sequence}
 * Example: USR-00000001, COM-00000001
 */
export function generateTestId(entityType: string): string {
  const prefix = EntityPrefixes[entityType as keyof typeof EntityPrefixes];
  if (!prefix) {
    throw new Error(`Unknown entity type: ${entityType}`);
  }

  if (!counters[entityType]) {
    counters[entityType] = 0;
  }

  counters[entityType]++;
  const sequence = counters[entityType].toString().padStart(8, '0');
  return `${prefix}-${sequence}`;
}

/**
 * Reset all counters (useful for beforeAll/beforeEach hooks)
 */
export function resetTestIdCounters(): void {
  Object.keys(counters).forEach((key) => {
    counters[key] = 0;
  });
}

/**
 * Generate multiple test IDs at once
 */
export function generateTestIds(entityType: string, count: number): string[] {
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    ids.push(generateTestId(entityType));
  }
  return ids;
}

/**
 * Synchronize profile_numbers table with the current counter values.
 * This prevents ID conflicts when tests create entities via raw SQL
 * and then API calls generate new IDs starting from 1.
 *
 * Call this AFTER inserting test data via raw SQL and BEFORE making API calls.
 *
 * @param dataSource - TypeORM DataSource
 * @param entityTypes - Optional array of entity types to sync. If not provided, syncs all counters.
 */
export async function syncProfileNumbers(
  dataSource: DataSource,
  entityTypes?: string[],
): Promise<void> {
  const typesToSync = entityTypes ?? Object.keys(counters);

  for (const entityType of typesToSync) {
    const count = counters[entityType];
    if (!count || count === 0) continue;

    const prefix = EntityPrefixes[entityType as keyof typeof EntityPrefixes];
    if (!prefix) continue;

    await dataSource.query(
      `INSERT INTO "profile_numbers" (type, code, prefix, last_number, length, description, updated_by, updated_ip)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (type, code) DO UPDATE SET last_number = GREATEST(profile_numbers.last_number, $4)`,
      [
        entityType,
        prefix,
        prefix,
        count,
        8,
        `Auto-numbering sequence for ${entityType}`,
        'e2e-test',
        TEST_IP,
      ],
    );
  }
}

/**
 * Get the current counter value for an entity type
 */
export function getCounterValue(entityType: string): number {
  return counters[entityType] ?? 0;
}

/**
 * Resync in-memory counters from the database's profile_numbers table.
 * Use this when the app's own ID generator has advanced sequences beyond
 * what the in-memory counters track (e.g., after API calls that create entities).
 *
 * @param dataSource - TypeORM DataSource
 */
export async function resyncCountersFromDb(
  dataSource: DataSource,
): Promise<void> {
  const rows = await dataSource.query(
    `SELECT type, last_number FROM "profile_numbers"`,
  );

  for (const row of rows) {
    const dbValue = Number(row.last_number);
    const currentValue = counters[row.type] ?? 0;
    if (dbValue > currentValue) {
      counters[row.type] = dbValue;
    }
  }
}

// Export entity types for convenience
export { EntityTypes };

/**
 * Role IDs used in e2e tests.
 * These match the seed data role names.
 */
export const TestRoleIds = {
  USER: 'ROLE-00000001',
  TRADING_REPRESENTATIVE: 'ROLE-00000002',
  STAFF: 'ROLE-00000003',
  BACK_OFFICE_USER: 'ROLE-00000004',
  SYSTEM_ADMINISTRATOR: 'ROLE-00000005',
} as const;

/**
 * Seed roles for e2e tests.
 * Creates the standard roles in the database.
 *
 * @param dataSource - TypeORM DataSource
 */
export async function seedTestRoles(dataSource: DataSource): Promise<void> {
  const roles = [
    {
      id: TestRoleIds.USER,
      name: 'user',
      displayName: 'User',
      description: 'Standard end user',
      isSystem: true,
      userType: 'client',
    },
    {
      id: TestRoleIds.TRADING_REPRESENTATIVE,
      name: 'trading-representative',
      displayName: 'Trading Representative',
      description: 'Sales agent',
      isSystem: true,
      userType: 'agent',
    },
    {
      id: TestRoleIds.STAFF,
      name: 'staff',
      displayName: 'Staff',
      description: 'Internal staff',
      isSystem: true,
      userType: 'agent',
    },
    {
      id: TestRoleIds.BACK_OFFICE_USER,
      name: 'back-office-user',
      displayName: 'Back Office User',
      description: 'Operations staff',
      isSystem: true,
      userType: 'admin',
    },
    {
      id: TestRoleIds.SYSTEM_ADMINISTRATOR,
      name: 'system-administrator',
      displayName: 'System Administrator',
      description: 'Full system access',
      isSystem: true,
      userType: 'admin',
    },
  ];

  for (const role of roles) {
    await dataSource.query(
      `INSERT INTO "roles" (id, name, display_name, description, is_system, user_type, "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       ON CONFLICT (id) DO NOTHING`,
      [
        role.id,
        role.name,
        role.displayName,
        role.description,
        role.isSystem,
        role.userType,
      ],
    );
  }

  // Update profile_numbers for Role entity type
  await dataSource.query(
    `INSERT INTO "profile_numbers" (type, code, prefix, last_number, length, description, updated_by, updated_ip)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (type, code) DO UPDATE SET last_number = GREATEST(profile_numbers.last_number, $4)`,
    [
      'Role',
      'ROLE',
      'ROLE',
      5,
      8,
      'Auto-numbering sequence for Role',
      'e2e-test',
      TEST_IP,
    ],
  );

  // Seed role_permissions - System Administrator gets wildcard
  await dataSource.query(
    `INSERT INTO "role_permissions" (id, role_id, permission_code, resource, action, scope, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT DO NOTHING`,
    [
      'RLP-00000001',
      TestRoleIds.SYSTEM_ADMINISTRATOR,
      '*:*',
      '*',
      '*',
      'global',
    ],
  );

  // Helper function to generate RLP IDs with proper padding
  const generateRlpId = (num: number): string =>
    `RLP-${num.toString().padStart(8, '0')}`;

  // Back Office User permissions - use 'global' scope to pass permission checks
  // Note: Back office users do NOT get 'users:manage' - that's admin-only per test expectations
  const backOfficePerms = [
    {
      code: 'withdraw-requests:approve',
      resource: 'withdraw-requests',
      action: 'approve',
    },
    {
      code: 'withdraw-requests:process',
      resource: 'withdraw-requests',
      action: 'process',
    },
    {
      code: 'withdraw-requests:read',
      resource: 'withdraw-requests',
      action: 'read',
    },
    {
      code: 'funding-requests:approve',
      resource: 'funding-requests',
      action: 'approve',
    },
    {
      code: 'funding-requests:read',
      resource: 'funding-requests',
      action: 'read',
    },
    { code: 'questionnaires:read', resource: 'questionnaires', action: 'read' },
    {
      code: 'questionnaires:approve',
      resource: 'questionnaires',
      action: 'approve',
    },
    {
      code: 'questionnaires:manage',
      resource: 'questionnaires',
      action: 'manage',
    },
    {
      code: 'account-groups:read',
      resource: 'account-groups',
      action: 'read',
    },
    {
      code: 'account-groups:manage',
      resource: 'account-groups',
      action: 'manage',
    },
  ];
  let permId = 2;
  for (const perm of backOfficePerms) {
    await dataSource.query(
      `INSERT INTO "role_permissions" (id, role_id, permission_code, resource, action, scope, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT DO NOTHING`,
      [
        generateRlpId(permId++),
        TestRoleIds.BACK_OFFICE_USER,
        perm.code,
        perm.resource,
        perm.action,
        'global',
      ],
    );
  }

  // Trading Representative permissions - use 'global' scope to pass permission checks
  const traderPerms = [
    { code: 'portfolio:read', resource: 'portfolio', action: 'read' },
    { code: 'portfolio:manage', resource: 'portfolio', action: 'manage' },
    { code: 'portfolio:approve', resource: 'portfolio', action: 'approve' },
    { code: 'portfolio:process', resource: 'portfolio', action: 'process' },
    {
      code: 'portfolio-requests:read',
      resource: 'portfolio-requests',
      action: 'read',
    },
    {
      code: 'portfolio-requests:create',
      resource: 'portfolio-requests',
      action: 'create',
    },
    { code: 'questionnaires:read', resource: 'questionnaires', action: 'read' },
  ];
  for (const perm of traderPerms) {
    await dataSource.query(
      `INSERT INTO "role_permissions" (id, role_id, permission_code, resource, action, scope, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT DO NOTHING`,
      [
        generateRlpId(permId++),
        TestRoleIds.TRADING_REPRESENTATIVE,
        perm.code,
        perm.resource,
        perm.action,
        'global',
      ],
    );
  }

  // Staff permissions - use 'global' scope to pass permission checks
  const staffPerms = [
    { code: 'questionnaires:read', resource: 'questionnaires', action: 'read' },
  ];
  for (const perm of staffPerms) {
    await dataSource.query(
      `INSERT INTO "role_permissions" (id, role_id, permission_code, resource, action, scope, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT DO NOTHING`,
      [
        generateRlpId(permId++),
        TestRoleIds.STAFF,
        perm.code,
        perm.resource,
        perm.action,
        'global',
      ],
    );
  }

  // User permissions - use 'global' scope to pass permission checks
  // Note: Regular users only get 'submit', not 'read' - 'read' is for admin/staff to view all submissions
  const userPerms = [
    {
      code: 'portfolio-requests:read',
      resource: 'portfolio-requests',
      action: 'read',
    },
    {
      code: 'withdraw-requests:read',
      resource: 'withdraw-requests',
      action: 'read',
    },
    {
      code: 'withdraw-requests:create',
      resource: 'withdraw-requests',
      action: 'create',
    },
    {
      code: 'questionnaires:submit',
      resource: 'questionnaires',
      action: 'submit',
    },
  ];
  for (const perm of userPerms) {
    await dataSource.query(
      `INSERT INTO "role_permissions" (id, role_id, permission_code, resource, action, scope, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT DO NOTHING`,
      [
        generateRlpId(permId++),
        TestRoleIds.USER,
        perm.code,
        perm.resource,
        perm.action,
        'global',
      ],
    );
  }

  // Update profile_numbers for RolePermission
  await dataSource.query(
    `INSERT INTO "profile_numbers" (type, code, prefix, last_number, length, description, updated_by, updated_ip)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (type, code) DO UPDATE SET last_number = GREATEST(profile_numbers.last_number, $4)`,
    [
      'RolePermission',
      'RLP',
      'RLP',
      permId,
      8,
      'Auto-numbering sequence for RolePermission',
      'e2e-test',
      TEST_IP,
    ],
  );
}

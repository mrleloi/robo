/**
 * E2E Test Setup Helpers
 * Provides common setup utilities to reduce code duplication across E2E tests.
 */

import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import request from 'supertest';
import * as bcrypt from 'bcryptjs';
import { generateTestId, EntityTypes, TestRoleIds } from './test-id-generator';

/**
 * Configure the NestJS application with standard settings.
 * Sets up validation pipe, class serializer, API prefix, and versioning.
 */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
  });
}

/**
 * Clean up test resources.
 */
export async function cleanupE2E(
  app: INestApplication | undefined,
  dataSource: DataSource | undefined,
): Promise<void> {
  if (dataSource?.isInitialized) {
    await dataSource.destroy();
  }
  if (app) {
    await app.close();
  }
}

/**
 * Login and get JWT token for a user.
 */
export async function loginAndGetToken(
  app: INestApplication,
  username: string,
  password: string,
): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ username, password });
  return response.body.token;
}

/**
 * User data for test setup.
 */
export interface TestUserData {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  roleId: string;
}

/**
 * Create a test user in the database.
 * Returns the generated user ID.
 */
export async function createTestUser(
  dataSource: DataSource,
  user: TestUserData,
  companyId: string,
): Promise<string> {
  const userId = generateTestId(EntityTypes.USER);
  const hashedPassword = await bcrypt.hash(user.password, 10);
  await dataSource.query(
    `INSERT INTO "users" (id, username, password, "firstName", "lastName", role_id, company_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      userId,
      user.username,
      hashedPassword,
      user.firstName,
      user.lastName,
      user.roleId,
      companyId,
    ],
  );
  return userId;
}

/**
 * Create multiple test users in the database.
 * Returns a map of usernames to user IDs.
 */
export async function createTestUsers(
  dataSource: DataSource,
  users: TestUserData[],
  companyId: string,
): Promise<Map<string, string>> {
  const userIds = new Map<string, string>();
  for (const user of users) {
    const userId = await createTestUser(dataSource, user, companyId);
    userIds.set(user.username, userId);
  }
  return userIds;
}

/**
 * Create a test company in the database.
 * Returns the generated company ID.
 */
export async function createTestCompany(
  dataSource: DataSource,
  companyName: string,
): Promise<string> {
  const companyId = generateTestId(EntityTypes.COMPANY);
  await dataSource.query(
    `INSERT INTO "companies" (id, name, created_by, created_at, updated_by, updated_at)
     VALUES ($1, $2, $3, NOW(), $3, NOW())`,
    [companyId, companyName, 'system'],
  );
  return companyId;
}

/**
 * Add permissions to a role.
 */
export async function addPermissionsToRole(
  dataSource: DataSource,
  roleId: string,
  permissions: Array<{ code: string; resource: string; action: string }>,
  startPermId: number = 100,
): Promise<void> {
  let permId = startPermId;
  for (const perm of permissions) {
    await dataSource.query(
      `INSERT INTO "role_permissions" (id, role_id, permission_code, resource, action, scope, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT DO NOTHING`,
      [
        `RLP-${permId.toString().padStart(8, '0')}`,
        roleId,
        perm.code,
        perm.resource,
        perm.action,
        'global',
      ],
    );
    permId++;
  }
}

/**
 * Standard test users for E2E tests.
 */
export function createStandardTestUsers(
  prefix: string,
  passwords: { admin: string; backoffice: string; regular: string },
): {
  admin: TestUserData;
  backoffice: TestUserData;
  regular: TestUserData;
} {
  return {
    admin: {
      username: `${prefix}admin`,
      password: passwords.admin,
      firstName: 'Admin',
      lastName: 'User',
      roleId: TestRoleIds.SYSTEM_ADMINISTRATOR,
    },
    backoffice: {
      username: `${prefix}backoffice`,
      password: passwords.backoffice,
      firstName: 'Backoffice',
      lastName: 'User',
      roleId: TestRoleIds.BACK_OFFICE_USER,
    },
    regular: {
      username: `${prefix}regular`,
      password: passwords.regular,
      firstName: 'Regular',
      lastName: 'User',
      roleId: TestRoleIds.USER,
    },
  };
}

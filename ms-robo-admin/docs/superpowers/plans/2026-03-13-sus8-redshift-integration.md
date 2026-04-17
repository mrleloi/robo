# SUS8 Redshift Integration Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the SUS8 REST API integration with a direct Redshift datalake connection for incremental user synchronization.

**Architecture:** Port/Adapter swap — rename `Sus8ApiPort` → `Sus8DataPort`, delete the HTTP adapter, create a new `pg`-based Redshift adapter. Update `UserSyncService` for timestamp-based incremental sync with a persistent watermark stored in `system_parameters`. No new npm packages required (`pg` is already a transitive dependency via TypeORM).

**Tech Stack:** NestJS, node-postgres (`pg`), TypeORM (existing), AWS Redshift (PostgreSQL-compatible)

**DI Note:** `SUS8_DATA_PORT` uses a Symbol token (consistent with `SUS8_API_PORT` and `KEYCLOAK_ADMIN_PORT`). `SystemParameterRepository` uses the abstract class as DI token (consistent with `PersistenceModule` wiring). Both follow existing codebase conventions.

**Spec:** `docs/superpowers/specs/2026-03-13-sus8-redshift-integration-design.md`

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/infrastructure/config/sus8/sus8-config.type.ts` | Rewrite | Redshift connection type definition |
| `src/infrastructure/config/sus8/sus8.config.ts` | Rewrite | Env var mapping + validation for Redshift |
| `src/shared/constants/injection-tokens.ts:123` | Edit | Rename `SUS8_API_PORT` → `SUS8_DATA_PORT` |
| `src/core/application/user-sync/ports/sus8-api.port.ts` | Delete | Old HTTP port |
| `src/core/application/user-sync/ports/sus8-data.port.ts` | Create | New data port with `fetchNewUsersSince(since: Date)` |
| `src/core/application/user-sync/ports/index.ts` | Edit | Update barrel export |
| `src/infrastructure/external/sus8/sus8-api.adapter.ts` | Delete | Old HTTP adapter |
| `src/infrastructure/external/sus8/sus8-data.adapter.ts` | Create | New Redshift adapter using `pg` Pool |
| `src/core/application/user-sync/services/user-sync.service.ts` | Rewrite | Incremental sync + persistent watermark |
| `src/presentation/modules/user-sync.module.ts` | Rewrite | Swap adapter, remove HttpModule |
| `.env.example:54-61` | Edit | Redshift env vars |
| `test/unit/core/application/user-sync/services/user-sync.service.spec.ts` | Create | Unit tests for sync service |

---

## Chunk 1: Configuration & Port Layer

### Task 1: Update SUS8 Config Type

**Files:**
- Rewrite: `src/infrastructure/config/sus8/sus8-config.type.ts`

- [ ] **Step 1: Rewrite the config type**

Replace the entire file with:

```typescript
export type Sus8Config = {
  redshift: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    schema: string;
    ssl: boolean;
  };
  syncCron: string;
  syncEnabled: boolean;
};
```

- [ ] **Step 2: Verify TypeScript compiles (expect errors — downstream consumers not updated yet)**

Run: `bunx tsc --noEmit 2>&1 | head -20`
Expected: Errors in `sus8.config.ts` and `sus8-api.adapter.ts` (they reference old fields). This is expected — we fix them next.

---

### Task 2: Update SUS8 Config Loader

**Files:**
- Rewrite: `src/infrastructure/config/sus8/sus8.config.ts`

- [ ] **Step 1: Rewrite the config loader**

Replace the entire file with:

```typescript
import { registerAs } from '@nestjs/config';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Sus8Config } from './sus8-config.type';
import validateConfig from '@shared/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_HOST: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  SUS8_REDSHIFT_PORT: number;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_DATABASE: string;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_USER: string;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_PASSWORD: string;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_SCHEMA: string;

  @IsBoolean()
  @IsOptional()
  SUS8_REDSHIFT_SSL: boolean;

  @IsString()
  @IsOptional()
  SUS8_SYNC_CRON: string;

  @IsBoolean()
  @IsOptional()
  SUS8_SYNC_ENABLED: boolean;
}

export default registerAs<Sus8Config>('sus8', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    redshift: {
      host: process.env.SUS8_REDSHIFT_HOST ?? '',
      port: parseInt(process.env.SUS8_REDSHIFT_PORT ?? '5439', 10),
      database: process.env.SUS8_REDSHIFT_DATABASE ?? 'dev',
      user: process.env.SUS8_REDSHIFT_USER ?? '',
      password: process.env.SUS8_REDSHIFT_PASSWORD ?? '',
      schema: process.env.SUS8_REDSHIFT_SCHEMA ?? 'utrade_robo',
      ssl: process.env.SUS8_REDSHIFT_SSL !== 'false',
    },
    syncCron: process.env.SUS8_SYNC_CRON ?? '0 0 2 * * *',
    syncEnabled: process.env.SUS8_SYNC_ENABLED === 'true',
  };
});
```

---

### Task 3: Update .env.example

**Files:**
- Edit: `.env.example:54-61`

- [ ] **Step 1: Replace SUS8 env vars**

Replace lines 54-61:

```env
# ============================================================================
# SUS8 Integration (Redshift Datalake)
# ============================================================================
SUS8_REDSHIFT_HOST=your-cluster.region.redshift.amazonaws.com
SUS8_REDSHIFT_PORT=5439
SUS8_REDSHIFT_DATABASE=dev
SUS8_REDSHIFT_USER=readonly_user
SUS8_REDSHIFT_PASSWORD=
SUS8_REDSHIFT_SCHEMA=utrade_robo
SUS8_REDSHIFT_SSL=true
SUS8_SYNC_CRON=0 0 2 * * *
SUS8_SYNC_ENABLED=false
```

---

### Task 4: Rename Injection Token

**Files:**
- Edit: `src/shared/constants/injection-tokens.ts:123`

- [ ] **Step 1: Rename the token**

Change line 123 from:
```typescript
export const SUS8_API_PORT = Symbol('SUS8_API_PORT');
```
To:
```typescript
export const SUS8_DATA_PORT = Symbol('SUS8_DATA_PORT');
```

---

### Task 5: Replace Port Definition

**Files:**
- Delete: `src/core/application/user-sync/ports/sus8-api.port.ts`
- Create: `src/core/application/user-sync/ports/sus8-data.port.ts`

- [ ] **Step 1: Delete the old port file**

```bash
rm src/core/application/user-sync/ports/sus8-api.port.ts
```

- [ ] **Step 2: Create the new port file**

Create `src/core/application/user-sync/ports/sus8-data.port.ts`:

```typescript
export interface Sus8User {
  email: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  employeeId?: string;
  companyId?: string;
  branchId?: string;
  roleCode?: string;
  createdAt: Date;
  [key: string]: unknown;
}

export abstract class Sus8DataPort {
  abstract fetchNewUsersSince(since: Date): Promise<Sus8User[]>;
}
```

- [ ] **Step 3: Update barrel export**

Replace `src/core/application/user-sync/ports/index.ts` contents with:

```typescript
export { Sus8DataPort, type Sus8User } from './sus8-data.port';
export {
  KeycloakAdminPort,
  type KeycloakCreateUserPayload,
} from './keycloak-admin.port';
```

- [ ] **Step 4: Commit config + port layer**

```bash
git add -A
git commit -m "refactor: replace SUS8 HTTP config and port with Redshift data port"
```

---

## Chunk 2: Adapter & Service Layer

### Task 6: Replace SUS8 Adapter

**Files:**
- Delete: `src/infrastructure/external/sus8/sus8-api.adapter.ts`
- Create: `src/infrastructure/external/sus8/sus8-data.adapter.ts`

- [ ] **Step 1: Delete old HTTP adapter**

```bash
rm src/infrastructure/external/sus8/sus8-api.adapter.ts
```

- [ ] **Step 2: Create new Redshift adapter**

Create `src/infrastructure/external/sus8/sus8-data.adapter.ts`:

```typescript
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { AllConfigType } from '@infrastructure/config';
import { Sus8DataPort, Sus8User } from '@core/application/user-sync/ports';

@Injectable()
export class Sus8DataAdapter
  extends Sus8DataPort
  implements OnModuleDestroy
{
  private readonly pool: Pool;
  private readonly schema: string;
  private readonly logger = new Logger(Sus8DataAdapter.name);

  constructor(configService: ConfigService<AllConfigType>) {
    super();
    const config = configService.getOrThrow('sus8', { infer: true });
    this.schema = config.redshift.schema;

    if (!/^[a-z_][a-z0-9_]*$/.test(this.schema)) {
      throw new Error(`Invalid Redshift schema name: ${this.schema}`);
    }

    this.pool = new Pool({
      host: config.redshift.host,
      port: config.redshift.port,
      database: config.redshift.database,
      user: config.redshift.user,
      password: config.redshift.password,
      ssl: config.redshift.ssl ? { rejectUnauthorized: false } : false,
      max: 2,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      statement_timeout: 60000,
    });
  }

  async fetchNewUsersSince(since: Date): Promise<Sus8User[]> {
    this.logger.log(
      `Fetching users from Redshift created since ${since.toISOString()}`,
    );

    const result = await this.pool.query(
      `SELECT * FROM ${this.schema}.user_table WHERE created_at > $1 AND created_at IS NOT NULL ORDER BY created_at ASC`,
      [since],
    );

    this.logger.log(`Fetched ${result.rows.length} new users from Redshift`);
    return result.rows.map((row) => this.mapToSus8User(row));
  }

  // Column mapping — placeholder until Redshift table access is granted
  private mapToSus8User(row: Record<string, unknown>): Sus8User {
    return {
      email: row.email as string,
      firstName: row.first_name as string | undefined,
      lastName: row.last_name as string | undefined,
      username: row.username as string | undefined,
      employeeId: row.employee_id as string | undefined,
      companyId: row.company_id as string | undefined,
      branchId: row.branch_id as string | undefined,
      roleCode: row.role_code as string | undefined,
      createdAt: new Date(row.created_at as string),
    };
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
    this.logger.log('Redshift connection pool closed');
  }
}
```

---

### Task 7: Rewrite UserSyncService

**Files:**
- Rewrite: `src/core/application/user-sync/services/user-sync.service.ts`

- [ ] **Step 1: Rewrite the service with incremental sync + watermark**

Replace the entire file with:

```typescript
import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { randomBytes } from 'crypto';
import type { AllConfigType } from '@infrastructure/config';
import type { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { SystemParameterRepository } from '@persistence/repositories/abstracts/system-parameter.repository';
import { Sus8DataPort, Sus8User } from '../ports/sus8-data.port';
import { KeycloakAdminPort } from '../ports/keycloak-admin.port';
import {
  USER_REPOSITORY,
  SUS8_DATA_PORT,
  KEYCLOAK_ADMIN_PORT,
} from '@shared/constants/injection-tokens';

@Injectable()
export class UserSyncService implements OnModuleInit {
  private readonly logger = new Logger(UserSyncService.name);

  private readonly syncEnabled: boolean;
  private readonly syncCron: string;

  constructor(
    @Inject(SUS8_DATA_PORT)
    private readonly sus8Data: Sus8DataPort,
    @Inject(KEYCLOAK_ADMIN_PORT)
    private readonly keycloakAdmin: KeycloakAdminPort,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    private readonly systemParameterRepository: SystemParameterRepository,
    private readonly schedulerRegistry: SchedulerRegistry,
    configService: ConfigService<AllConfigType>,
  ) {
    this.syncEnabled = configService.getOrThrow('sus8.syncEnabled', {
      infer: true,
    });
    this.syncCron = configService.getOrThrow('sus8.syncCron', { infer: true });
  }

  onModuleInit(): void {
    if (!this.syncEnabled) {
      this.logger.log('SUS8 user sync is disabled');
      return;
    }

    const job = new CronJob(this.syncCron, () => this.handleUserSync());
    this.schedulerRegistry.addCronJob('sus8-user-sync', job);
    job.start();

    this.logger.log(`SUS8 user sync scheduled: ${this.syncCron}`);
  }

  async handleUserSync(): Promise<void> {
    this.logger.log('SUS8 user sync started');

    const lastSyncTime = await this.getLastSyncTime();

    let sus8Users: Sus8User[];
    try {
      sus8Users = await this.sus8Data.fetchNewUsersSince(lastSyncTime);
    } catch (error) {
      this.logger.error(
        `Failed to fetch users from SUS8: ${error instanceof Error ? error.message : String(error)}`,
      );
      return;
    }

    this.logger.log(`Fetched ${sus8Users.length} users from SUS8`);

    let created = 0;
    let skipped = 0;
    let errors = 0;
    let lastSuccessfulCreatedAt: Date | null = null;

    for (const sus8User of sus8Users) {
      try {
        const processed = await this.processUser(sus8User);
        if (processed) {
          created++;
        } else {
          skipped++;
        }
        lastSuccessfulCreatedAt = sus8User.createdAt;
      } catch (error) {
        errors++;
        this.logger.error(
          `Failed to process SUS8 user ${sus8User.email}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (lastSuccessfulCreatedAt) {
      await this.saveLastSyncTime(lastSuccessfulCreatedAt);
    }

    this.logger.log(
      `SUS8 user sync completed. Total: ${sus8Users.length}, Created: ${created}, Skipped: ${skipped}, Errors: ${errors}`,
    );
  }

  private async processUser(sus8User: Sus8User): Promise<boolean> {
    const existingUser = await this.userRepository.findByContactEmail(
      sus8User.email,
    );

    if (existingUser) {
      return false;
    }

    let keycloakUserId = await this.keycloakAdmin.findUserByEmail(
      sus8User.email,
    );

    if (!keycloakUserId) {
      const temporaryPassword = this.generateTemporaryPassword();

      keycloakUserId = await this.keycloakAdmin.createUser({
        username: sus8User.username ?? sus8User.email,
        email: sus8User.email,
        firstName: sus8User.firstName,
        lastName: sus8User.lastName,
        enabled: true,
        credentials: [
          {
            type: 'password',
            value: temporaryPassword,
            temporary: true,
          },
        ],
      });

      this.logger.log(
        `Created Keycloak user for ${sus8User.email}: ${keycloakUserId}`,
      );
    }

    // TODO: roleId and companyId should come from SUS8 data or default config
    await this.userRepository.create({
      username: sus8User.username ?? sus8User.email,
      keycloakSubjectId: keycloakUserId,
      roleId: '', // To be mapped from SUS8 data
      firstName: sus8User.firstName ?? null,
      lastName: sus8User.lastName ?? null,
      companyId: '', // To be mapped from SUS8 data
    });

    this.logger.log(`Created local user for ${sus8User.email}`);
    return true;
  }

  private async getLastSyncTime(): Promise<Date> {
    const value = await this.systemParameterRepository.getValue(
      'Sync',
      'SUS8_LAST_SYNC_TIME',
    );
    return value ? new Date(value) : new Date(0);
  }

  private async saveLastSyncTime(time: Date): Promise<void> {
    const existing = await this.systemParameterRepository.findByTypeAndCode(
      'Sync',
      'SUS8_LAST_SYNC_TIME',
    );
    if (existing) {
      await this.systemParameterRepository.update(existing.id, {
        value: time.toISOString(),
      });
    } else {
      await this.systemParameterRepository.create({
        type: 'Sync',
        code: 'SUS8_LAST_SYNC_TIME',
        value: time.toISOString(),
        description: 'Last successful SUS8 user sync timestamp',
      });
    }
  }

  private generateTemporaryPassword(): string {
    return randomBytes(16).toString('base64url');
  }
}
```

---

### Task 8: Rewrite UserSyncModule

**Files:**
- Rewrite: `src/presentation/modules/user-sync.module.ts`

- [ ] **Step 1: Replace module wiring**

Replace the entire file with:

```typescript
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { UserSyncService } from '@core/application/user-sync/services/user-sync.service';
import { Sus8DataAdapter } from '@infrastructure/external/sus8/sus8-data.adapter';
import { KeycloakAdminAdapter } from '@infrastructure/external/keycloak/keycloak-admin.adapter';
import {
  SUS8_DATA_PORT,
  KEYCLOAK_ADMIN_PORT,
} from '@shared/constants/injection-tokens';

@Module({
  imports: [ScheduleModule.forRoot()],
  providers: [
    UserSyncService,
    Sus8DataAdapter,
    KeycloakAdminAdapter,
    { provide: SUS8_DATA_PORT, useExisting: Sus8DataAdapter },
    { provide: KEYCLOAK_ADMIN_PORT, useExisting: KeycloakAdminAdapter },
  ],
})
export class UserSyncModule {}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `bunx tsc --noEmit`
Expected: No errors (all references updated)

- [ ] **Step 3: Run lint**

Run: `bun run lint`
Expected: Only pre-existing warnings (no new errors)

- [ ] **Step 4: Commit adapter + service + module**

```bash
git add -A
git commit -m "feat: implement Redshift datalake adapter with incremental sync"
```

---

## Chunk 3: Unit Tests

### Task 9: Unit Tests for UserSyncService

**Files:**
- Create: `test/unit/core/application/user-sync/services/user-sync.service.spec.ts`

- [ ] **Step 1: Create test file**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { UserSyncService } from '@core/application/user-sync/services/user-sync.service';
import { Sus8DataPort, Sus8User } from '@core/application/user-sync/ports';
import { KeycloakAdminPort } from '@core/application/user-sync/ports';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { SystemParameterRepository } from '@persistence/repositories/abstracts/system-parameter.repository';
import {
  SUS8_DATA_PORT,
  KEYCLOAK_ADMIN_PORT,
  USER_REPOSITORY,
} from '@shared/constants/injection-tokens';

describe('UserSyncService', () => {
  let service: UserSyncService;
  let sus8Data: jest.Mocked<Sus8DataPort>;
  let keycloakAdmin: jest.Mocked<KeycloakAdminPort>;
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let systemParameterRepository: jest.Mocked<SystemParameterRepository>;

  const mockSus8User = (overrides: Partial<Sus8User> = {}): Sus8User => ({
    email: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    username: 'johndoe',
    createdAt: new Date('2026-03-13T00:00:00Z'),
    ...overrides,
  });

  beforeEach(async () => {
    sus8Data = {
      fetchNewUsersSince: jest.fn().mockResolvedValue([]),
    } as any;

    keycloakAdmin = {
      findUserByEmail: jest.fn().mockResolvedValue(null),
      createUser: jest.fn().mockResolvedValue('kc-user-id'),
      getServiceToken: jest.fn().mockResolvedValue('token'),
    } as any;

    userRepository = {
      findByContactEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'local-user-id' }),
    } as any;

    systemParameterRepository = {
      getValue: jest.fn().mockResolvedValue(null),
      findByTypeAndCode: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'param-id' }),
      update: jest.fn().mockResolvedValue({ id: 'param-id' }),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserSyncService,
        { provide: SUS8_DATA_PORT, useValue: sus8Data },
        { provide: KEYCLOAK_ADMIN_PORT, useValue: keycloakAdmin },
        { provide: USER_REPOSITORY, useValue: userRepository },
        {
          provide: SystemParameterRepository,
          useValue: systemParameterRepository,
        },
        {
          provide: SchedulerRegistry,
          useValue: { addCronJob: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const config: Record<string, unknown> = {
                'sus8.syncEnabled': false,
                'sus8.syncCron': '0 0 2 * * *',
              };
              return config[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<UserSyncService>(UserSyncService);
  });

  describe('handleUserSync', () => {
    it('should fetch users since last sync time', async () => {
      const lastSync = '2026-03-12T00:00:00.000Z';
      systemParameterRepository.getValue.mockResolvedValue(lastSync);
      sus8Data.fetchNewUsersSince.mockResolvedValue([]);

      await service.handleUserSync();

      expect(sus8Data.fetchNewUsersSince).toHaveBeenCalledWith(
        new Date(lastSync),
      );
    });

    it('should use epoch when no previous sync exists', async () => {
      systemParameterRepository.getValue.mockResolvedValue(null);
      sus8Data.fetchNewUsersSince.mockResolvedValue([]);

      await service.handleUserSync();

      expect(sus8Data.fetchNewUsersSince).toHaveBeenCalledWith(new Date(0));
    });

    it('should skip existing users', async () => {
      const user = mockSus8User();
      sus8Data.fetchNewUsersSince.mockResolvedValue([user]);
      userRepository.findByContactEmail.mockResolvedValue({
        id: 'existing',
      } as any);

      await service.handleUserSync();

      expect(keycloakAdmin.createUser).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should create new user in Keycloak and locally', async () => {
      const user = mockSus8User();
      sus8Data.fetchNewUsersSince.mockResolvedValue([user]);
      userRepository.findByContactEmail.mockResolvedValue(null);
      keycloakAdmin.findUserByEmail.mockResolvedValue(null);
      keycloakAdmin.createUser.mockResolvedValue('kc-id-123');

      await service.handleUserSync();

      expect(keycloakAdmin.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'test@example.com',
          username: 'johndoe',
        }),
      );
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'johndoe',
          keycloakSubjectId: 'kc-id-123',
        }),
      );
    });

    it('should reuse existing Keycloak user', async () => {
      const user = mockSus8User();
      sus8Data.fetchNewUsersSince.mockResolvedValue([user]);
      userRepository.findByContactEmail.mockResolvedValue(null);
      keycloakAdmin.findUserByEmail.mockResolvedValue('existing-kc-id');

      await service.handleUserSync();

      expect(keycloakAdmin.createUser).not.toHaveBeenCalled();
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          keycloakSubjectId: 'existing-kc-id',
        }),
      );
    });

    it('should save watermark as last successful user createdAt', async () => {
      const user1 = mockSus8User({
        email: 'a@test.com',
        createdAt: new Date('2026-03-13T01:00:00Z'),
      });
      const user2 = mockSus8User({
        email: 'b@test.com',
        createdAt: new Date('2026-03-13T02:00:00Z'),
      });
      sus8Data.fetchNewUsersSince.mockResolvedValue([user1, user2]);

      await service.handleUserSync();

      expect(systemParameterRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'Sync',
          code: 'SUS8_LAST_SYNC_TIME',
          value: '2026-03-13T02:00:00.000Z',
        }),
      );
    });

    it('should update existing watermark parameter', async () => {
      const user = mockSus8User();
      sus8Data.fetchNewUsersSince.mockResolvedValue([user]);
      systemParameterRepository.findByTypeAndCode.mockResolvedValue({
        id: 'existing-param-id',
      } as any);

      await service.handleUserSync();

      expect(systemParameterRepository.update).toHaveBeenCalledWith(
        'existing-param-id',
        { value: user.createdAt.toISOString() },
      );
    });

    it('should advance watermark to last successful user on partial failure', async () => {
      const user1 = mockSus8User({
        email: 'ok@test.com',
        createdAt: new Date('2026-03-13T01:00:00Z'),
      });
      const user2 = mockSus8User({
        email: 'fail@test.com',
        createdAt: new Date('2026-03-13T02:00:00Z'),
      });
      sus8Data.fetchNewUsersSince.mockResolvedValue([user1, user2]);

      // user1 succeeds
      userRepository.findByContactEmail
        .mockResolvedValueOnce(null) // user1 not found
        .mockRejectedValueOnce(new Error('DB error')); // user2 errors
      keycloakAdmin.findUserByEmail.mockResolvedValueOnce(null);
      keycloakAdmin.createUser.mockResolvedValueOnce('kc-1');

      await service.handleUserSync();

      // Watermark should be user1's createdAt, not user2's
      expect(systemParameterRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          value: '2026-03-13T01:00:00.000Z',
        }),
      );
    });

    it('should not advance watermark when all users error', async () => {
      const user = mockSus8User();
      sus8Data.fetchNewUsersSince.mockResolvedValue([user]);
      userRepository.findByContactEmail.mockRejectedValue(
        new Error('DB error'),
      );

      await service.handleUserSync();

      expect(systemParameterRepository.create).not.toHaveBeenCalled();
      expect(systemParameterRepository.update).not.toHaveBeenCalled();
    });

    it('should handle fetch error gracefully', async () => {
      sus8Data.fetchNewUsersSince.mockRejectedValue(
        new Error('Connection refused'),
      );

      await expect(service.handleUserSync()).resolves.not.toThrow();
    });
  });
});
```

- [ ] **Step 2: Run the tests**

Run: `bun run test -- test/unit/core/application/user-sync/services/user-sync.service.spec.ts`
Expected: All 9 tests pass

- [ ] **Step 3: Run full test suite to check no regressions**

Run: `bun run test`
Expected: All tests pass

- [ ] **Step 4: Run lint on all changed files**

Run: `bun run lint`
Expected: No new errors

- [ ] **Step 5: Commit tests**

```bash
git add -A
git commit -m "test: add unit tests for UserSyncService with Redshift incremental sync"
```

---

## Verification Checklist

After all tasks complete, verify:

- [ ] `bunx tsc --noEmit` — zero errors
- [ ] `bun run lint` — no new errors
- [ ] `bun run test` — all tests pass
- [ ] No references to `Sus8ApiPort`, `Sus8ApiAdapter`, `SUS8_API_PORT`, `SUS8_BASE_URL`, `SUS8_API_KEY`, or `SUS8_TIMEOUT` remain in `src/` (search with `grep -r`)
- [ ] `sus8-api.port.ts` and `sus8-api.adapter.ts` are deleted
- [ ] `.env.example` has Redshift variables, not HTTP variables

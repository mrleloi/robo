# SUS8 Redshift Integration Design

## Overview

Replace the current SUS8 REST API integration with a direct Redshift datalake connection for user synchronization. The sync purpose remains the same: pull new users from SUS8 data, create them in Keycloak SSO, and save them to the local PostgreSQL database.

## Context

### Current State

- `Sus8ApiAdapter` uses `HttpService` (axios) to fetch users from a REST API endpoint
- `UserSyncService` runs on a cron schedule, fetches all users, and processes new ones
- No incremental sync — fetches all users every run, skips existing ones by email lookup
- `roleId` and `companyId` mapping are unresolved TODOs (hardcoded empty strings)

### Target State

- `Sus8DataAdapter` connects directly to a Redshift cluster using the `pg` driver
- Timestamp-based incremental sync: only query users created since the last successful sync
- Last sync timestamp persisted in `system_parameters` table for durability across restarts
- Redshift schema: `utrade_robo`, database: `dev`

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Connection method | Raw `pg` client (node-postgres) | Simplest approach; Redshift is PG-compatible but not identical — ORM may generate unsupported SQL. We only need one SELECT query. `pg` is already an indirect dependency via TypeORM. |
| Sync strategy | Timestamp-based incremental (`WHERE created_at > $1`) | Efficient for large datasets; avoids re-scanning all users every run |
| New user detection | `created_at > last_sync_time` | Provided by the Redshift table |
| User updates | Not handled — new users only | If a user already exists locally, skip entirely |
| Sync watermark persistence | `system_parameters` table (type: `Sync`, code: `SUS8_LAST_SYNC_TIME`) | Survives app restarts; uses existing infrastructure. Injected via abstract class token (not Symbol) per codebase convention. |
| Watermark on partial failure | Advance to last successfully processed user's `createdAt` | Ensures errored users are retried on next sync; results are ordered by `created_at ASC` |
| Port naming | Rename `Sus8ApiPort` to `Sus8DataPort` | Reflects that the data source is no longer a REST API |
| Token naming | Rename `SUS8_API_PORT` to `SUS8_DATA_PORT` | Consistent with port rename |

## Configuration

### Environment Variables (replaces current SUS8 HTTP config)

```env
# Redshift Connection
SUS8_REDSHIFT_HOST=your-cluster.region.redshift.amazonaws.com
SUS8_REDSHIFT_PORT=5439
SUS8_REDSHIFT_DATABASE=dev
SUS8_REDSHIFT_USER=readonly_user
SUS8_REDSHIFT_PASSWORD=secret
SUS8_REDSHIFT_SCHEMA=utrade_robo
SUS8_REDSHIFT_SSL=true

# Sync Schedule (unchanged)
SUS8_SYNC_CRON=0 0 2 * * *
SUS8_SYNC_ENABLED=false
```

### Config Type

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

## Port & Data Model

### Sus8User Interface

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
```

### Sus8DataPort

```typescript
export abstract class Sus8DataPort {
  abstract fetchNewUsersSince(since: Date): Promise<Sus8User[]>;
}
```

## Adapter Implementation

### Sus8DataAdapter

```typescript
@Injectable()
export class Sus8DataAdapter extends Sus8DataPort implements OnModuleDestroy {
  private readonly pool: Pool;
  private readonly schema: string;
  private readonly logger = new Logger(Sus8DataAdapter.name);

  constructor(configService: ConfigService<AllConfigType>) {
    super();
    const config = configService.getOrThrow('sus8', { infer: true });
    this.schema = config.redshift.schema;
    // Validate schema name to prevent SQL injection (identifiers can't be parameterized)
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
      max: 2, // Single cron query — no need for large pool
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      statement_timeout: 60000, // 60s query timeout
    });
  }

  async fetchNewUsersSince(since: Date): Promise<Sus8User[]> {
    this.logger.log(`Fetching users from Redshift created since ${since.toISOString()}`);

    const result = await this.pool.query(
      `SELECT * FROM ${this.schema}.user_table WHERE created_at > $1 AND created_at IS NOT NULL ORDER BY created_at ASC`,
      [since],
    );

    this.logger.log(`Fetched ${result.rows.length} new users from Redshift`);
    return result.rows.map((row) => this.mapToSus8User(row));
  }

  private mapToSus8User(row: Record<string, unknown>): Sus8User {
    // Column mapping will be finalized when Redshift table access is granted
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

**Note:** The `mapToSus8User` column mapping is placeholder. It will be updated when access to the actual Redshift user table is granted.

## Sync Service Changes

### Incremental Sync with Persistent Watermark

```typescript
@Injectable()
export class UserSyncService implements OnModuleInit {
  constructor(
    @Inject(SUS8_DATA_PORT) private readonly sus8Data: Sus8DataPort,
    @Inject(KEYCLOAK_ADMIN_PORT) private readonly keycloakAdmin: KeycloakAdminPort,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepositoryPort,
    private readonly systemParameterRepository: SystemParameterRepository,
    private readonly schedulerRegistry: SchedulerRegistry,
    configService: ConfigService<AllConfigType>,
  ) { ... }

  async handleUserSync(): Promise<void> {
    const lastSyncTime = await this.getLastSyncTime();

    const sus8Users = await this.sus8Data.fetchNewUsersSince(lastSyncTime);

    let lastSuccessfulCreatedAt: Date | null = null;

    // ... process users (same skip-if-exists + create-in-keycloak + create-locally logic) ...
    // On each successful processUser(sus8User):
    //   lastSuccessfulCreatedAt = sus8User.createdAt;

    // Only advance watermark to the last successfully processed user's createdAt.
    // This ensures failed users are retried on the next sync run.
    if (lastSuccessfulCreatedAt) {
      await this.saveLastSyncTime(lastSuccessfulCreatedAt);
    }
  }

  private async getLastSyncTime(): Promise<Date> {
    const value = await this.systemParameterRepository.getValue('Sync', 'SUS8_LAST_SYNC_TIME');
    return value ? new Date(value) : new Date(0);
  }

  private async saveLastSyncTime(time: Date): Promise<void> {
    const existing = await this.systemParameterRepository.findByTypeAndCode('Sync', 'SUS8_LAST_SYNC_TIME');
    if (existing) {
      await this.systemParameterRepository.update(existing.id, { value: time.toISOString() });
    } else {
      await this.systemParameterRepository.create({
        type: 'Sync',
        code: 'SUS8_LAST_SYNC_TIME',
        value: time.toISOString(),
        description: 'Last successful SUS8 user sync timestamp',
      });
    }
  }
}
```

## Module Wiring

```typescript
@Module({
  imports: [ScheduleModule.forRoot()],  // HttpModule removed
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

## File Change Summary

| File | Action | Description |
|------|--------|-------------|
| `src/infrastructure/config/sus8/sus8-config.type.ts` | Update | Replace HTTP fields with Redshift DB config |
| `src/infrastructure/config/sus8/sus8.config.ts` | Update | New env var mapping and validation |
| `src/core/application/user-sync/ports/sus8-api.port.ts` | Rename to `sus8-data.port.ts` | Rename port class, update `fetchNewUsersSince` |
| `src/core/application/user-sync/ports/index.ts` | Update | Update barrel export |
| `src/infrastructure/external/sus8/sus8-api.adapter.ts` | Delete | Remove HTTP adapter |
| `src/infrastructure/external/sus8/sus8-data.adapter.ts` | Create | New pg-based Redshift adapter |
| `src/core/application/user-sync/services/user-sync.service.ts` | Update | Incremental sync + persistent watermark |
| `src/presentation/modules/user-sync.module.ts` | Update | Swap adapter, remove HttpModule |
| `src/shared/constants/injection-tokens.ts` | Update | Rename `SUS8_API_PORT` to `SUS8_DATA_PORT` |
| `.env.example` | Update | Redshift connection variables |
| `src/infrastructure/config/config.type.ts` | Update | Update AllConfigType if needed |
| `src/infrastructure/config/index.ts` | Update | Update config barrel if needed |

## Dependencies

No new npm packages required. The `pg` package is already installed as a transitive dependency of TypeORM's PostgreSQL driver.

## Open Items

1. **Redshift table name and column mapping** — will be finalized when table access is granted
2. **`roleId` and `companyId` mapping** — the current TODOs in `processUser()` should be resolved using `Sus8User.roleCode` and `Sus8User.companyId` from Redshift (requires understanding how Redshift role/company codes map to our local UUIDs)
3. **Table name configuration** — may want to make the Redshift table name configurable via env var for flexibility
4. **Replace `SELECT *` with explicit column list** — once Redshift schema is confirmed, enumerate columns to prevent silent breakage on schema changes

import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppDataSource } from '@persistence/config/data-source';
import { databaseConfig } from '@persistence/config';
import {
  appConfig,
  keycloakConfig,
  onboardingConfig,
  sus8Config,
} from '@infrastructure/config';
import { PersistenceModule } from '@persistence/persistence.module';
import { UserSyncModule } from '@presentation/modules/user-sync.module';
import { UserSyncService } from './services/user-sync.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        databaseConfig,
        appConfig,
        keycloakConfig,
        onboardingConfig,
        sus8Config,
      ],
      envFilePath: ['.env'],
    }),
    TypeOrmModule.forRoot({
      ...AppDataSource.options,
      logging: false,
    } as any),
    PersistenceModule,
    UserSyncModule,
  ],
})
class SyncAppModule {}

/**
 * Run SUS8 user sync manually.
 *
 * Usage:
 * ```bash
 * bun run sync:sus8                # Full sync
 * bun run sync:sus8 -- --limit 10  # Sync only 10 accounts
 * ```
 */
async function runSync() {
  const limitIdx = process.argv.indexOf('--limit');
  const limit =
    limitIdx !== -1 ? parseInt(process.argv[limitIdx + 1], 10) : undefined;

  if (limit !== undefined && (isNaN(limit) || limit <= 0)) {
    console.error('Invalid --limit value. Must be a positive integer.');
    process.exit(1);
  }

  const mode = limit ? '(limit: ' + limit + ')' : '(full sync)';
  console.log(`Starting SUS8 user sync ${mode}...\n`);

  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log('Database connection established.\n');
  }

  const app = await NestFactory.create(SyncAppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const syncService = app.get(UserSyncService);
  await syncService.handleUserSync({ limit });

  await app.close();
  await AppDataSource.destroy();

  console.log('\nSUS8 sync completed.');
  process.exit(0);
}

runSync().catch((error) => {
  console.error('\nSUS8 sync failed:');
  console.error(error);
  process.exit(1);
});

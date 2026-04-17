import { Type } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';

import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';
import { PersistenceModule } from '@persistence/persistence.module';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { IdentityModule } from '@presentation/modules/identity.module';
import { StorageModule } from '@infrastructure/external/storage';

import { appConfig, authConfig, storageConfig } from '@infrastructure/config';
import { databaseConfig } from '@persistence/config';

/**
 * Options for creating a test module builder.
 */
export interface CreateTestModuleOptions {
  /**
   * Additional feature modules to include in the test module.
   * IdentityModule is always included by default.
   */
  featureModules?: Type<any>[];
}

/**
 * Creates a pre-configured TestingModuleBuilder with common E2E test setup.
 *
 * This factory provides:
 * - ConfigModule with standard configs (auth, app, database)
 * - EventEmitterModule
 * - TypeOrmModule with test database configuration (synchronize: true, dropSchema: true)
 * - PersistenceModule and IdentityModule
 * - JwtAuthGuard as global guard
 * - DomainExceptionFilter as global filter
 *
 * @param options - Configuration options for the test module
 * @returns A TestingModuleBuilder ready for compilation
 *
 * @example
 * ```typescript
 * const moduleFixture = await createTestModuleBuilder({
 *   featureModules: [InstrumentModule, AccountModule],
 * }).compile();
 * ```
 */
export function createTestModuleBuilder(
  options: CreateTestModuleOptions = {},
): TestingModuleBuilder {
  const { featureModules = [] } = options;

  // Set STORAGE_BACKEND to database for e2e tests (no MinIO dependency)
  process.env.STORAGE_BACKEND = 'database';

  return Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        load: [authConfig, appConfig, databaseConfig, storageConfig],
        ignoreEnvFile: false,
      }),
      EventEmitterModule.forRoot(),
      TypeOrmModule.forRootAsync({
        useClass: TypeOrmConfigService,
        dataSourceFactory: async (
          typeOrmOptions: DataSourceOptions | undefined,
        ) => {
          if (!typeOrmOptions) {
            throw new Error('DataSource options are required');
          }
          const testOptions: DataSourceOptions = {
            ...typeOrmOptions,
            logging: false,
            synchronize: true,
            dropSchema: true,
          };
          return new DataSource(testOptions).initialize();
        },
      }),
      PersistenceModule,
      StorageModule.forRoot(),
      IdentityModule,
      ...featureModules,
    ],
    providers: [
      {
        provide: APP_GUARD,
        useClass: JwtAuthGuard,
      },
      {
        provide: APP_FILTER,
        useClass: DomainExceptionFilter,
      },
    ],
  });
}

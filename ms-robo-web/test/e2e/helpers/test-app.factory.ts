/**
 * Test Application Factory
 * Reduces duplication by providing a single factory for creating test NestJS applications.
 */
import {
  ClassSerializerInterceptor,
  INestApplication,
  Type,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, Reflector } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';

import { TypeOrmConfigService } from '@persistence/config/typeorm-config.service';
import { PersistenceModule } from '@persistence/persistence.module';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { JwtAuthGuard } from '@presentation/http/shared/guards';
import { IdentityModule } from '@presentation/modules/identity.module';

import { authConfig, appConfig } from '@infrastructure/config';
import { databaseConfig } from '@persistence/config';

/**
 * Options for creating a test application
 */
export interface TestAppOptions {
  /**
   * Additional feature modules to import (e.g., AccountModule, FundingRequestModule)
   * IdentityModule is always included by default
   */
  modules?: Type<unknown>[];

  /**
   * Additional config loaders
   * Base configs (authConfig, appConfig, databaseConfig) are always included
   */

  additionalConfigs?: any[];
}

/**
 * Result of creating a test application
 */
export interface TestAppResult {
  app: INestApplication;
  dataSource: DataSource;
  moduleFixture: TestingModule;
}

/**
 * Create a test NestJS application with standard configuration.
 *
 * This factory handles:
 * - ConfigModule with test environment settings
 * - EventEmitterModule
 * - TypeOrmModule with test database (dropSchema: true, synchronize: true)
 * - PersistenceModule and IdentityModule (always included)
 * - ValidationPipe, ClassSerializerInterceptor
 * - API versioning with URI prefix
 * - JwtAuthGuard and DomainExceptionFilter
 *
 * @param options - Configuration options for the test app
 * @returns Promise containing app, dataSource, and moduleFixture
 *
 * @example
 * ```typescript
 * const { app, dataSource } = await createTestApp({
 *   modules: [AccountModule, FundingRequestModule],
 * });
 * ```
 */
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<TestAppResult> {
  const { modules = [], additionalConfigs = [] } = options;

  // Build config array
  const configLoaders = [
    authConfig,
    appConfig,
    databaseConfig,
    ...additionalConfigs,
  ];

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        load: configLoaders,
        ignoreEnvFile: false,
      }),
      EventEmitterModule.forRoot(),
      TypeOrmModule.forRootAsync({
        useClass: TypeOrmConfigService,
        dataSourceFactory: async (opts: DataSourceOptions | undefined) => {
          if (!opts) {
            throw new Error('DataSource options are required');
          }
          const testOptions: DataSourceOptions = {
            ...opts,
            logging: false,
            synchronize: true,
            dropSchema: true,
          };
          return new DataSource(testOptions).initialize();
        },
      }),
      PersistenceModule,
      IdentityModule,
      ...modules,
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
  }).compile();

  const app = moduleFixture.createNestApplication();

  // Configure validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Enable serialization (for @Exclude decorator to work)
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // Configure API prefix and versioning
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
  });

  await app.init();

  const dataSource = moduleFixture.get<DataSource>(DataSource);

  return { app, dataSource, moduleFixture };
}

/**
 * Clean up test application resources.
 * Call this in afterAll() to properly close connections.
 *
 * @param app - The NestJS application instance
 * @param dataSource - The TypeORM DataSource instance
 *
 * @example
 * ```typescript
 * afterAll(async () => {
 *   await closeTestApp(app, dataSource);
 * });
 * ```
 */
export async function closeTestApp(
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

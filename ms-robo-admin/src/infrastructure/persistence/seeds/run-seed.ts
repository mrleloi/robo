import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { SeedService } from './seed.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AppDataSource } from '../config/data-source';
import { databaseConfig } from '../config';
import { appConfig } from '@infrastructure/config';

/**
 * Parse command line arguments
 */
function parseArgs(): { refresh: boolean } {
  const args = process.argv.slice(2);
  return {
    refresh: args.includes('--refresh') || args.includes('-r'),
  };
}

/**
 * Run Database Seeds
 *
 * This script bootstraps a standalone NestJS application with only the
 * necessary modules for seeding, runs the seeds, and then closes the app.
 *
 * Usage:
 * ```bash
 * bun run seed:run              # Normal seeding (skip existing data)
 * bun run seed:run --refresh    # Clear all data and re-seed
 * bun run seed:run -r           # Short form for --refresh
 * ```
 */
async function runSeed() {
  const { refresh } = parseArgs();

  console.log('🌱 Initializing seed application...\n');

  if (refresh) {
    console.log('⚠️  Refresh mode: All existing seed data will be cleared!\n');
  }

  // Initialize TypeORM data source
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log('📦 Database connection established\n');
  }

  // Create a standalone NestJS application for seeding
  const app = await NestFactory.create(
    {
      module: class SeedAppModule {},
      imports: [
        // Load configuration
        ConfigModule.forRoot({
          isGlobal: true,
          load: [databaseConfig, appConfig],
          envFilePath: ['.env'],
        }),

        // Setup TypeORM with existing data source
        TypeOrmModule.forRoot({
          ...AppDataSource.options,
          logging: false,
        } as any),

        // Import seed module
        SeedModule,
      ],
    },
    {
      logger: false, // Disable NestJS logger for cleaner output
    },
  );

  // Get seed service and run seeds
  const seedService = app.get(SeedService);
  await seedService.run({ refresh });

  // Close the application and database connection
  await app.close();
  await AppDataSource.destroy();

  console.log('\n👋 Seed application closed.');
  process.exit(0);
}

// Run the seed with error handling
runSeed().catch((error) => {
  console.error('\n❌ Seed failed with error:');
  console.error(error);
  process.exit(1);
});

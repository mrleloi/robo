import { Injectable } from '@nestjs/common';
import { UserSeedService } from './user/user-seed.service';
import { FieldPropertySeedService } from './field-property/field-property-seed.service';
import { QuestionSeedService } from './question/question-seed.service';
import { OrganizationSeedService } from './organization/organization-seed.service';
import { ProfileNumberSeedService } from './profile-number/profile-number-seed.service';
import { AuthorizationSeedService } from './authorization/authorization-seed.service';
import { InstrumentSeedService } from './instrument/instrument-seed.service';
import { PortfolioSeedService } from './portfolio/portfolio-seed.service';
import { PublicHolidaySeedService } from './public-holiday/public-holiday-seed.service';

export interface SeedOptions {
  refresh?: boolean;
}

@Injectable()
export class SeedService {
  constructor(
    private readonly profileNumberSeedService: ProfileNumberSeedService,
    private readonly fieldPropertySeedService: FieldPropertySeedService,
    private readonly userSeedService: UserSeedService,
    private readonly organizationSeedService: OrganizationSeedService,
    private readonly questionSeedService: QuestionSeedService,
    private readonly authorizationSeedService: AuthorizationSeedService,
    private readonly instrumentSeedService: InstrumentSeedService,
    private readonly portfolioSeedService: PortfolioSeedService,
    private readonly publicHolidaySeedService: PublicHolidaySeedService,
  ) {}

  async run(options: SeedOptions = {}) {
    const { refresh = false } = options;

    if (refresh) {
      console.log('🔄 Refresh mode enabled - clearing existing data...\n');
      await this.clearAll();
    }

    console.log('Starting database seeding...\n');

    try {
      // Run all seed services in order
      // 0. Profile numbers first (ID sequences for all entities)
      await this.profileNumberSeedService.run();

      // 1. Field properties (lookup tables used by other modules)
      await this.fieldPropertySeedService.run();

      // 2. Authorization data (roles & permissions) - must exist before users
      await this.authorizationSeedService.run();

      // 3. Organization hierarchy (company -> branch)
      // Companies must exist before users (users require companyId)
      await this.organizationSeedService.run();

      // 4. Users with associated entities (agents/clients/accounts based on role userType)
      // This now handles everything that CreateUserHandler does:
      // - User creation with password hashing via PasswordHasherPort
      // - Agent + Account creation for agent userType roles
      // - Client + Account + ClientAccount creation for client userType roles
      await this.userSeedService.run();

      // 5. Instruments (financial securities master data)
      await this.instrumentSeedService.run();

      // 6. Portfolios with details (depends on instruments + company)
      await this.portfolioSeedService.run();

      // 7. Questionnaire data (CIP questions) - references company
      await this.questionSeedService.run();

      // 8. Public holidays (Singapore 2025-2026) - standalone reference data
      await this.publicHolidaySeedService.run();

      console.log('\nDatabase seeding completed successfully!');
    } catch (error) {
      console.error('\nDatabase seeding failed:', error);
      throw error;
    }
  }

  /**
   * Clear all seeded data in reverse order of dependencies
   */
  private async clearAll() {
    try {
      // Clear in reverse order of dependencies
      // 8. Public holidays (standalone)
      await this.publicHolidaySeedService.clear();

      // 7. Questions first (depends on company)
      await this.questionSeedService.clear();

      // 6. Portfolios (depends on instruments + company)
      await this.portfolioSeedService.clear();

      // 5. Instruments
      await this.instrumentSeedService.clear();

      // 4. Users and associated entities (depends on org, roles)
      await this.userSeedService.clear();

      // 3. Organization data (depends on nothing except contacts)
      await this.organizationSeedService.clear();

      // 2. Authorization data (roles/permissions)
      await this.authorizationSeedService.clear();

      // 1. Field properties
      await this.fieldPropertySeedService.clear();

      // 0. Profile numbers (ID sequences)
      await this.profileNumberSeedService.clear();

      console.log('✅ All existing data cleared\n');
    } catch (error) {
      console.error('❌ Failed to clear data:', error);
      throw error;
    }
  }
}

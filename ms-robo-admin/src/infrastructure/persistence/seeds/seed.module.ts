import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { UserSeedService } from './user/user-seed.service';
import { FieldPropertySeedService } from './field-property/field-property-seed.service';
import { QuestionSeedService } from './question/question-seed.service';
import { OrganizationSeedService } from './organization/organization-seed.service';
import { ProfileNumberSeedService } from './profile-number/profile-number-seed.service';
import { AuthorizationSeedService } from './authorization/authorization-seed.service';
import { InstrumentSeedService } from './instrument/instrument-seed.service';
import { PortfolioSeedService } from './portfolio/portfolio-seed.service';
import { PublicHolidaySeedService } from './public-holiday/public-holiday-seed.service';

// Entities
import {
  UserEntity,
  QuestionEntity,
  QuestionAnswerEntity,
  QuestionSubmissionEntity,
  CompanyEntity,
  BranchEntity,
  AgentEntity,
  ContactEntity,
  FieldPropertyEntity,
  AccountEntity,
  ClientEntity,
  ClientAccountEntity,
  AccountGroupEntity,
  InstrumentEntity,
  PortfolioEntity,
  PortfolioDetailEntity,
  PublicHolidayEntity,
} from '@persistence/entities';
import { ProfileNumberEntity } from '@persistence/entities/system/profile-number.entity';
import {
  RoleEntity,
  RolePermissionEntity,
} from '@persistence/entities/authorization';

// ID Generator and Password Hasher
import { SequentialIdGeneratorAdapter } from '@infrastructure/external/id-generator/sequential-id-generator.adapter';
import { BcryptPasswordHasherAdapter } from '@infrastructure/external/bcrypt/bcrypt-password-hasher.adapter';
import {
  ID_GENERATOR,
  PASSWORD_HASHER,
} from '@shared/constants/injection-tokens';

/**
 * Seed Module
 *
 * Provides database seeding functionality for initial data population.
 * This module is used by the CLI command to seed the database.
 *
 * To run seeding:
 * ```bash
 * bun run seed:run
 * ```
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      // Identity
      UserEntity,

      // Organization
      CompanyEntity,
      BranchEntity,
      AgentEntity,
      ContactEntity,

      // Account
      AccountEntity,
      ClientEntity,
      ClientAccountEntity,
      AccountGroupEntity,

      // Instrument
      InstrumentEntity,

      // Portfolio
      PortfolioEntity,
      PortfolioDetailEntity,

      // Questionnaire
      QuestionEntity,
      QuestionAnswerEntity,
      QuestionSubmissionEntity,

      // System
      FieldPropertyEntity,
      ProfileNumberEntity,

      // Authorization
      RoleEntity,
      RolePermissionEntity,

      // Reference
      PublicHolidayEntity,
    ]),
  ],
  providers: [
    // ID Generator
    SequentialIdGeneratorAdapter,
    {
      provide: ID_GENERATOR,
      useExisting: SequentialIdGeneratorAdapter,
    },
    // Password Hasher
    BcryptPasswordHasherAdapter,
    {
      provide: PASSWORD_HASHER,
      useExisting: BcryptPasswordHasherAdapter,
    },
    // Seed Services
    SeedService,
    ProfileNumberSeedService,
    UserSeedService,
    FieldPropertySeedService,
    QuestionSeedService,
    OrganizationSeedService,
    AuthorizationSeedService,
    InstrumentSeedService,
    PortfolioSeedService,
    PublicHolidaySeedService,
  ],
  exports: [SeedService],
})
export class SeedModule {}

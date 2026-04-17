import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CompanyEntity,
  BranchEntity,
  ContactEntity,
  AccountGroupEntity,
} from '@persistence/entities';
import {
  companySeedData,
  branchSeedData,
  accountGroupSeedData,
  ContactSeedData,
} from './organization-seed.data';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class OrganizationSeedService {
  constructor(
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
    @InjectRepository(BranchEntity)
    private readonly branchRepository: Repository<BranchEntity>,
    @InjectRepository(ContactEntity)
    private readonly contactRepository: Repository<ContactEntity>,
    @InjectRepository(AccountGroupEntity)
    private readonly accountGroupRepository: Repository<AccountGroupEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  /**
   * Seed companies, branches, and account groups.
   * Agents are now created in UserSeedService based on role userType.
   */
  async run() {
    console.log('  Seeding organizations...');

    // 1. Seed companies
    await this.seedCompanies();

    // 2. Seed branches
    await this.seedBranches();

    // 3. Seed account groups (required for account creation)
    await this.seedAccountGroups();

    console.log('  Organization seeding completed!');
  }

  private async seedCompanies() {
    const count = await this.companyRepository.count();

    if (count > 0) {
      console.log('  Companies already exist. Skipping company seeding.');
      return;
    }

    console.log('  Seeding companies...');

    for (const companyData of companySeedData) {
      const existingCompany = await this.companyRepository.findOne({
        where: { name: companyData.name },
      });

      if (!existingCompany) {
        // Generate ID
        const id = await this.idGenerator.generate(EntityTypes.COMPANY);

        // Create contact if provided
        let contactId: string | null = null;
        if (companyData.contact) {
          const contact = await this.createContact(companyData.contact);
          contactId = contact.id;
        }

        const company = this.companyRepository.create({
          id,
          name: companyData.name,
          registerNo: companyData.registerNo,
          website: companyData.website,
          contactId,
        });

        await this.companyRepository.save(company);
        console.log(`    Created company: ${id} - ${companyData.name}`);
      } else {
        console.log(`    Company already exists: ${companyData.name}`);
      }
    }
  }

  private async seedBranches() {
    const count = await this.branchRepository.count();

    if (count > 0) {
      console.log('  Branches already exist. Skipping branch seeding.');
      return;
    }

    console.log('  Seeding branches...');

    for (const branchData of branchSeedData) {
      const existingBranch = await this.branchRepository.findOne({
        where: { name: branchData.name },
      });

      if (!existingBranch) {
        // Find parent company by name (derived from companyCode which was the old refCode)
        const company = await this.companyRepository.findOne({
          where: { name: branchData.companyName },
        });

        if (!company) {
          console.log(
            `    Skipping branch ${branchData.name}: Company ${branchData.companyName} not found`,
          );
          continue;
        }

        // Generate ID
        const id = await this.idGenerator.generate(EntityTypes.BRANCH);

        // Create contact if provided
        let contactId: string | null = null;
        if (branchData.contact) {
          const contact = await this.createContact(branchData.contact);
          contactId = contact.id;
        }

        const branch = this.branchRepository.create({
          id,
          companyId: company.id,
          name: branchData.name,
          oldName: branchData.oldName,
          contactId,
        });

        await this.branchRepository.save(branch);
        console.log(`    Created branch: ${id} - ${branchData.name}`);
      } else {
        console.log(`    Branch already exists: ${branchData.name}`);
      }
    }
  }

  private async seedAccountGroups() {
    const count = await this.accountGroupRepository.count();

    if (count > 0) {
      console.log(
        '  Account groups already exist. Skipping account group seeding.',
      );
      return;
    }

    console.log('  Seeding account groups...');

    for (const groupData of accountGroupSeedData) {
      const existingGroup = await this.accountGroupRepository.findOne({
        where: { name: groupData.name },
      });

      if (!existingGroup) {
        const id = await this.idGenerator.generate(EntityTypes.ACCOUNT_GROUP);

        const accountGroup = this.accountGroupRepository.create({
          id,
          name: groupData.name,
          category: groupData.category,
          tradeSource: groupData.tradeSource,
        });

        await this.accountGroupRepository.save(accountGroup);
        console.log(`    Created account group: ${id} - ${groupData.name}`);
      } else {
        console.log(`    Account group already exists: ${groupData.name}`);
      }
    }
  }

  private async createContact(
    contactData: ContactSeedData,
  ): Promise<ContactEntity> {
    // Look for existing contact by email or name (contact entity doesn't have code)
    const existingContact = await this.contactRepository.findOne({
      where: { email: contactData.email },
    });

    if (existingContact) {
      return existingContact;
    }

    // Generate ID
    const id = await this.idGenerator.generate(EntityTypes.CONTACT);

    const contact = this.contactRepository.create({
      id,
      name: contactData.name,
      email: contactData.email,
      tel1Country: contactData.tel1Country,
      tel1: contactData.tel1,
      addr1: contactData.addr1,
      addr2: contactData.addr2,
      postcode: contactData.postcode,
      state: contactData.state,
      country: contactData.country,
    });

    return this.contactRepository.save(contact);
  }

  /**
   * Clear all organization data for refresh seeding
   * Deletes in reverse order of dependencies
   */
  async clear() {
    console.log('  Clearing organization data...');

    // Delete in reverse order of dependencies
    await this.accountGroupRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared account groups');

    await this.branchRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared branches');

    await this.companyRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared companies');

    await this.contactRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared contacts');
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  UserEntity,
  CompanyEntity,
  BranchEntity,
  AgentEntity,
  AccountEntity,
  ClientEntity,
  ClientAccountEntity,
  EntityStatus,
  TradeSource,
} from '@persistence/entities';
import { RoleEntity, UserType } from '@persistence/entities/authorization';
import { userSeedData, UserSeedData } from './user-seed.data';
import {
  ID_GENERATOR,
  PASSWORD_HASHER,
} from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import type { PasswordHasherPort } from '@core/application/identity/ports/password-hasher.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { UserRegistrationService } from '@core/domain/identity/services/user-registration.service';

@Injectable()
export class UserSeedService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
    @InjectRepository(BranchEntity)
    private readonly branchRepository: Repository<BranchEntity>,
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
    @InjectRepository(AgentEntity)
    private readonly agentRepository: Repository<AgentEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepository: Repository<AccountEntity>,
    @InjectRepository(ClientEntity)
    private readonly clientRepository: Repository<ClientEntity>,
    @InjectRepository(ClientAccountEntity)
    private readonly clientAccountRepository: Repository<ClientAccountEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  async run() {
    const count = await this.userRepository.count();

    // Only seed if database is empty
    if (count > 0) {
      console.log('  Users already exist. Skipping user seeding.');
      return;
    }

    console.log('  Seeding users...');

    // Get default company
    const defaultCompany = await this.companyRepository.findOne({
      where: {},
      order: { createdAt: 'ASC' },
    });

    if (!defaultCompany) {
      console.log('    No company found. Please run organization seed first.');
      return;
    }

    // Get all roles and build a map from role name to role entity
    const roles = await this.roleRepository.find();
    const roleNameToRole = new Map(roles.map((r) => [r.name, r]));

    for (const userData of userSeedData) {
      await this.seedUser(userData, defaultCompany, roleNameToRole);
    }

    console.log('  User seeding completed!');
  }

  private async seedUser(
    userData: UserSeedData,
    company: CompanyEntity,
    roleNameToRole: Map<string, RoleEntity>,
  ) {
    const existingUser = await this.userRepository.findOne({
      where: { username: userData.username },
    });

    if (existingUser) {
      console.log(`    User already exists: ${userData.username}`);
      return;
    }

    // Get role
    const role = roleNameToRole.get(userData.roleName);
    if (!role) {
      console.log(
        `    Role not found for ${userData.username}: ${userData.roleName}`,
      );
      return;
    }

    const userType: UserType = role.userType;

    // Validate role requirements
    if (
      UserRegistrationService.isAgentUserType(userType) &&
      !userData.branchName
    ) {
      console.log(
        `    Branch required for agent role ${userData.roleName}: ${userData.username}`,
      );
      return;
    }

    // Get branch for agent userType
    let branch: BranchEntity | null = null;
    if (userData.branchName) {
      branch = await this.branchRepository.findOne({
        where: { name: userData.branchName },
      });
      if (!branch) {
        console.log(
          `    Branch not found for ${userData.username}: ${userData.branchName}`,
        );
        return;
      }
    }

    // Generate ID
    const userId = await this.idGenerator.generate(EntityTypes.USER);

    // Hash password using port
    const hashedPassword = await this.passwordHasher.hash(userData.password);

    // Create user
    const user = this.userRepository.create({
      id: userId,
      username: userData.username,
      firstName: userData.firstName,
      lastName: userData.lastName,
      password: hashedPassword,
      companyId: company.id,
      roleId: role.id,
    });

    await this.userRepository.save(user);
    console.log(
      `    Created user: ${userId} - ${userData.username} (${userData.roleName})`,
    );

    // Create associated entities based on userType (without accounts)
    if (UserRegistrationService.isAgentUserType(userType)) {
      await this.createAgent(user, branch!, userData);
    } else if (UserRegistrationService.isClientUserType(userType)) {
      await this.createClient(user, userData);
    }
    // Admin userType: no associated entities created
  }

  private async createAgent(
    user: UserEntity,
    branch: BranchEntity,
    userData: UserSeedData,
  ) {
    const agentId = await this.idGenerator.generate(EntityTypes.AGENT);

    const names = UserRegistrationService.generateEntityNames({
      firstName: user.firstName ?? undefined,
      lastName: user.lastName ?? undefined,
      username: user.username,
    });

    const agent = this.agentRepository.create({
      id: agentId,
      userId: user.id,
      branchId: branch.id,
      name: userData.agentInfo?.name ?? names.agentName,
      shortName: userData.agentInfo?.shortName ?? null,
      nric: userData.agentInfo?.nric ?? null,
      tradeGroup: userData.agentInfo?.tradeGroup ?? null,
      tradeSource: userData.agentInfo?.tradeSource ?? TradeSource.INTERNAL,
    });

    await this.agentRepository.save(agent);
    console.log(`      Created agent: ${agentId} - ${agent.name}`);
  }

  private async createClient(user: UserEntity, userData: UserSeedData) {
    const clientId = await this.idGenerator.generate(EntityTypes.CLIENT);

    const names = UserRegistrationService.generateEntityNames({
      firstName: user.firstName ?? undefined,
      lastName: user.lastName ?? undefined,
      username: user.username,
    });

    const client = this.clientRepository.create({
      id: clientId,
      userId: user.id,
      name: userData.clientInfo?.name ?? names.clientName,
      shortName: userData.clientInfo?.shortName ?? null,
      nric: userData.clientInfo?.nric ?? null,
      gender: userData.clientInfo?.gender ?? null,
      dateOfBirth: userData.clientInfo?.dateOfBirth
        ? new Date(userData.clientInfo.dateOfBirth)
        : null,
      status: EntityStatus.ACTIVE,
    });

    await this.clientRepository.save(client);
    console.log(`      Created client: ${clientId} - ${client.name}`);
  }

  /**
   * Clear all user-related data for refresh seeding
   * Deletes in reverse order of dependencies
   */
  async clear() {
    console.log('  Clearing user data...');

    // Delete in reverse order of dependencies
    await this.clientAccountRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared client accounts');

    await this.clientRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared clients');

    await this.accountRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared accounts');

    await this.agentRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared agents');

    await this.userRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared users');
  }
}

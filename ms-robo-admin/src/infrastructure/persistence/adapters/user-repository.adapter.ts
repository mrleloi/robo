import { Inject, Injectable } from '@nestjs/common';
import {
  UserRepositoryPort,
  FindUsersOptions,
  CreateUserData,
  UserWithRelations,
  UserAgentInfo,
  UserClientInfo,
  UserAccountInfo,
} from '@core/application/identity/ports/user-repository.port';
import { User } from '@core/domain/identity/entities/user.entity';
import { NullableType, DeepPartial, LegacyUser } from '@shared/types';
import { SortUserDto } from '@shared/dto';
import {
  UserRepository,
  AgentRepository,
  ClientRepository,
  AccountRepository,
} from '@persistence/repositories';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import {
  AgentEntity,
  ClientEntity,
  AccountEntity,
} from '@persistence/entities';

/**
 * Adapter that bridges the legacy UserRepository to the new UserRepositoryPort.
 * This allows CQRS handlers to use the existing database infrastructure.
 */
@Injectable()
export class UserRepositoryAdapter implements UserRepositoryPort {
  constructor(
    private readonly legacyRepository: UserRepository,
    private readonly agentRepository: AgentRepository,
    private readonly clientRepository: ClientRepository,
    private readonly accountRepository: AccountRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<NullableType<User>> {
    const legacyUser = await this.legacyRepository.findById(id);
    return legacyUser ? this.toDomainUser(legacyUser) : null;
  }

  async findByIds(ids: string[]): Promise<User[]> {
    const legacyUsers = await this.legacyRepository.findByIds(ids);
    return legacyUsers.map((u) => this.toDomainUser(u));
  }

  async findByUsername(username: string): Promise<NullableType<User>> {
    const legacyUser = await this.legacyRepository.findByUsername(username);
    return legacyUser ? this.toDomainUser(legacyUser) : null;
  }

  async findByEmail(email: string): Promise<NullableType<User>> {
    const legacyUser = await this.legacyRepository.findByEmail(email);
    return legacyUser ? this.toDomainUser(legacyUser) : null;
  }

  async findByContactEmail(email: string): Promise<NullableType<User>> {
    const legacyUser = await this.legacyRepository.findByContactEmail(email);
    return legacyUser ? this.toDomainUser(legacyUser) : null;
  }

  async findManyWithPagination(options: FindUsersOptions): Promise<User[]> {
    const legacyUsers = await this.legacyRepository.findManyWithPagination({
      filterOptions: options.filterOptions
        ? {
            roles: options.filterOptions.role
              ? [{ id: options.filterOptions.role }]
              : undefined,
          }
        : null,
      sortOptions: options.sortOptions as SortUserDto[] | null | undefined,
      paginationOptions: options.paginationOptions,
    });
    return legacyUsers.map((u) => this.toDomainUser(u));
  }

  async findManyWithPaginationAndRelations(
    options: FindUsersOptions,
  ): Promise<UserWithRelations[]> {
    const users = await this.findManyWithPagination(options);

    // Load relations for each user (N+1 queries)
    const results: UserWithRelations[] = [];
    for (const user of users) {
      const withRelations = await this.findByIdWithRelations(user.id);
      if (withRelations) {
        results.push(withRelations);
      }
    }
    return results;
  }

  async create(data: CreateUserData): Promise<User> {
    const id = await this.idGenerator.generate(EntityTypes.USER);
    const legacyUser = await this.legacyRepository.create({
      id,
      username: data.username,
      password: data.password,
      keycloakSubjectId: data.keycloakSubjectId ?? null,
      email: data.email ?? null,
      referenceId: data.referenceId ?? null,
      roleId: data.roleId,
      firstName: data.firstName,
      lastName: data.lastName,
      companyId: data.companyId,
      contactId: data.contactId,
    } as LegacyUser);
    return this.toDomainUser(legacyUser);
  }

  async update(id: string, payload: DeepPartial<User>): Promise<User | null> {
    const updated = await this.legacyRepository.update(
      id,
      payload as Partial<LegacyUser>,
    );
    return updated ? this.toDomainUser(updated) : null;
  }

  async remove(id: string): Promise<void> {
    await this.legacyRepository.remove(id);
  }

  async hardDelete(id: string): Promise<void> {
    await this.legacyRepository.hardDelete(id);
  }

  async findByIdWithRelations(
    id: string,
  ): Promise<NullableType<UserWithRelations>> {
    const legacyUser = await this.legacyRepository.findById(id);
    if (!legacyUser) {
      return null;
    }

    const user = this.toDomainUser(legacyUser);

    // Load Agent if exists (for TR/Staff roles)
    const agentEntity = await this.agentRepository.findByUser(id);
    const agent = agentEntity ? this.toAgentInfo(agentEntity) : null;

    // Load Client if exists (for User role)
    const clientEntity = await this.clientRepository.findByUser(id);
    const client = clientEntity ? this.toClientInfo(clientEntity) : null;

    // Load Account - from Agent or from Client's default account
    let account: UserAccountInfo | null = null;
    if (agentEntity) {
      // Agent role: find account by agent
      const accounts = await this.accountRepository.findByAgent(agentEntity.id);
      if (accounts.length > 0) {
        account = this.toAccountInfo(accounts[0]);
      }
    } else if (clientEntity) {
      // Client role: find default account
      const accountEntity =
        await this.accountRepository.findDefaultByUserId(id);
      if (accountEntity) {
        account = this.toAccountInfo(accountEntity);
      }
    }

    return {
      user,
      agent,
      client,
      account,
    };
  }

  /**
   * Convert legacy User to new domain User entity.
   */
  private toDomainUser(legacy: LegacyUser): User {
    return User.reconstitute({
      id: legacy.id,
      username: legacy.username,
      password: legacy.password,
      keycloakSubjectId: legacy.keycloakSubjectId ?? null,
      roleId: legacy.roleId,
      firstName: legacy.firstName,
      lastName: legacy.lastName,
      companyId: legacy.companyId,
      contactId: legacy.contactId,
      createdAt: legacy.createdAt,
      updatedAt: legacy.updatedAt,
      deletedAt: legacy.deletedAt,
    });
  }

  private toAgentInfo(agent: AgentEntity): UserAgentInfo {
    return {
      id: agent.id,
      name: agent.name,
      shortName: agent.shortName,
      nric: agent.nric,
      tradeGroup: agent.tradeGroup,
      tradeSource: agent.tradeSource,
      branchId: agent.branchId,
    };
  }

  private toClientInfo(client: ClientEntity): UserClientInfo {
    return {
      id: client.id,
      name: client.name,
      shortName: client.shortName,
      nric: client.nric,
      gender: client.gender,
      dateOfBirth: client.dateOfBirth ? new Date(client.dateOfBirth) : null,
      status: client.status,
    };
  }

  private toAccountInfo(account: AccountEntity): UserAccountInfo {
    return {
      id: account.id,
      name: account.name,
      accountGroupId: account.accountGroupId,
      status: account.status,
    };
  }
}

import {
  AccountEntity,
  AccountGroupEntity,
  ClientEntity,
  ClientAccountEntity,
  EntityStatus,
  RiskLevel,
} from '@persistence/entities';
import type {
  IPaginationOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';

export interface PortfolioBasicData {
  id: string;
  name: string | null;
  riskLevel: RiskLevel;
}

export interface AccountWithPortfolioData {
  id: string;
  name: string | null;
  status: EntityStatus;
  portfolio: PortfolioBasicData | null;
}

export interface FindAccountGroupsOptions {
  paginationOptions: IPaginationOptions;
  filterOptions?: {
    category?: string;
    tradeSource?: string;
  } | null;
  sortOptions?: Array<{
    orderBy: string;
    order: 'ASC' | 'DESC';
  }> | null;
}

/**
 * Abstract repository for AccountGroup entities.
 */
export abstract class AccountGroupRepository {
  abstract findById(id: string): Promise<AccountGroupEntity | null>;
  abstract findByName(name: string): Promise<AccountGroupEntity | null>;
  abstract findDefault(): Promise<AccountGroupEntity | null>;
  abstract findAll(): Promise<AccountGroupEntity[]>;
  abstract findAllWithPagination(
    options: FindAccountGroupsOptions,
  ): Promise<AccountGroupEntity[]>;
  abstract create(
    data: Partial<AccountGroupEntity>,
  ): Promise<AccountGroupEntity>;
  abstract update(
    id: string,
    data: Partial<AccountGroupEntity>,
  ): Promise<AccountGroupEntity>;
  abstract softDelete(id: string): Promise<void>;
}

/**
 * Abstract repository for Account entities.
 */
export abstract class AccountRepository {
  abstract findById(id: string): Promise<AccountEntity | null>;
  abstract findByName(name: string): Promise<AccountEntity | null>;
  abstract findByAgent(agentId: string): Promise<AccountEntity[]>;
  abstract findByStatus(status: EntityStatus): Promise<AccountEntity[]>;
  abstract findDefaultByUserId(userId: string): Promise<AccountEntity | null>;
  abstract isOwnedByUser(accountId: string, userId: string): Promise<boolean>;
  abstract findByUserIdWithPortfolios(
    userId: string,
  ): Promise<AccountWithPortfolioData[]>;
  abstract findAll(options?: {
    skip?: number;
    take?: number;
  }): Promise<AccountEntity[]>;
  abstract create(data: Partial<AccountEntity>): Promise<AccountEntity>;
  abstract update(
    id: string,
    data: Partial<AccountEntity>,
  ): Promise<AccountEntity>;
  abstract softDelete(id: string): Promise<void>;
}

/**
 * Abstract repository for Client entities.
 */
export abstract class ClientRepository {
  abstract findById(id: string): Promise<ClientEntity | null>;
  abstract findByName(name: string): Promise<ClientEntity | null>;
  abstract findByNric(nric: string): Promise<ClientEntity | null>;
  abstract findByUser(userId: string): Promise<ClientEntity | null>;
  abstract findAll(options?: {
    skip?: number;
    take?: number;
  }): Promise<ClientEntity[]>;
  abstract create(data: Partial<ClientEntity>): Promise<ClientEntity>;
  abstract update(
    id: string,
    data: Partial<ClientEntity>,
  ): Promise<ClientEntity>;
  abstract softDelete(id: string): Promise<void>;
  abstract findWithFilters(
    filters: { search?: string; status?: EntityStatus },
    options?: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
    },
  ): Promise<PaginatedResult<ClientEntity>>;
}

/**
 * Abstract repository for ClientAccount (many-to-many relationship).
 */
export abstract class ClientAccountRepository {
  abstract findByClientAndAccount(
    clientId: string,
    accountId: string,
  ): Promise<ClientAccountEntity | null>;
  abstract findByClient(clientId: string): Promise<ClientAccountEntity[]>;
  abstract findByAccount(accountId: string): Promise<ClientAccountEntity[]>;
  abstract create(
    data: Partial<ClientAccountEntity>,
  ): Promise<ClientAccountEntity>;
  abstract update(
    id: string,
    data: Partial<ClientAccountEntity>,
  ): Promise<ClientAccountEntity>;
  abstract delete(id: string): Promise<void>;
}

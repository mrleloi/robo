import { User } from '@core/domain/identity/entities/user.entity';
import { NullableType } from '@shared/types/nullable.type';
import { DeepPartial } from '@shared/types/deep-partial.type';
import { IPaginationOptions } from '@shared/types/pagination.type';

export interface FindUsersOptions {
  filterOptions?: {
    role?: string;
  } | null;
  sortOptions?:
    | {
        orderBy: string;
        order: 'ASC' | 'DESC';
      }[]
    | null;
  paginationOptions: IPaginationOptions;
}

export interface CreateUserData {
  username: string;
  password?: string;
  keycloakSubjectId?: string | null;
  email?: string | null;
  referenceId?: string | null;
  roleId: string;
  firstName?: string | null;
  lastName?: string | null;
  companyId: string;
  contactId?: string | null;
}

/**
 * Agent info returned with user
 */
export interface UserAgentInfo {
  id: string;
  name: string | null;
  shortName?: string | null;
  nric?: string | null;
  tradeGroup?: string | null;
  tradeSource: string;
  branchId: string;
}

/**
 * Client info returned with user
 */
export interface UserClientInfo {
  id: string;
  name: string | null;
  shortName?: string | null;
  nric?: string | null;
  gender?: string | null;
  dateOfBirth?: Date | null;
  status: string;
}

/**
 * Account info returned with user
 */
export interface UserAccountInfo {
  id: string;
  name: string | null;
  accountGroupId: string;
  status: string;
}

/**
 * User with related entities (Agent/Client/Account)
 */
export interface UserWithRelations {
  user: User;
  agent?: UserAgentInfo | null;
  client?: UserClientInfo | null;
  account?: UserAccountInfo | null;
}

export interface UserRepositoryPort {
  findById(id: string): Promise<NullableType<User>>;
  findByIds(ids: string[]): Promise<User[]>;
  findByUsername(username: string): Promise<NullableType<User>>;
  findByEmail(email: string): Promise<NullableType<User>>;
  findByContactEmail(email: string): Promise<NullableType<User>>;
  findManyWithPagination(options: FindUsersOptions): Promise<User[]>;
  findManyWithPaginationAndRelations(
    options: FindUsersOptions,
  ): Promise<UserWithRelations[]>;
  findByIdWithRelations(id: string): Promise<NullableType<UserWithRelations>>;
  create(data: CreateUserData): Promise<User>;
  update(id: string, payload: DeepPartial<User>): Promise<User | null>;
  remove(id: string): Promise<void>;
  hardDelete(id: string): Promise<void>;
}

import {
  DeepPartial,
  NullableType,
  IPaginationOptions,
  LegacyUser,
} from '@shared/types';
import { FilterUserDto, SortUserDto } from '@shared/dto';

export abstract class UserRepository {
  abstract create(
    data: Omit<LegacyUser, 'id' | 'createdAt' | 'deletedAt' | 'updatedAt'>,
  ): Promise<LegacyUser>;

  abstract findManyWithPagination({
    filterOptions,
    sortOptions,
    paginationOptions,
  }: {
    filterOptions?: FilterUserDto | null;
    sortOptions?: SortUserDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<LegacyUser[]>;

  abstract findById(id: LegacyUser['id']): Promise<NullableType<LegacyUser>>;
  abstract findByIds(ids: LegacyUser['id'][]): Promise<LegacyUser[]>;
  abstract findByUsername(username: string): Promise<NullableType<LegacyUser>>;
  abstract findByEmail(email: string): Promise<NullableType<LegacyUser>>;
  abstract findByContactEmail(email: string): Promise<NullableType<LegacyUser>>;

  abstract update(
    id: LegacyUser['id'],
    payload: DeepPartial<LegacyUser>,
  ): Promise<LegacyUser | null>;

  abstract remove(id: LegacyUser['id']): Promise<void>;

  abstract hardDelete(id: LegacyUser['id']): Promise<void>;

  abstract countByRoleId(roleId: string): Promise<number>;
}

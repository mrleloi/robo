import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { FindOptionsWhere, Repository, In } from 'typeorm';
import { UserEntity } from '@persistence/entities';
import { NullableType, IPaginationOptions, LegacyUser } from '@shared/types';
import { FilterUserDto, SortUserDto } from '@shared/dto';
import { UserRepository } from '../abstracts/user.repository';
import { UserMapper } from '@persistence/mappers';

@Injectable()
export class UsersRelationalRepository implements UserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  async create(data: LegacyUser): Promise<LegacyUser> {
    const persistenceModel = UserMapper.toPersistence(data);
    const newEntity = await this.usersRepository.save(
      this.usersRepository.create(persistenceModel),
    );
    return UserMapper.toDomain(newEntity);
  }

  async findManyWithPagination({
    filterOptions,
    sortOptions,
    paginationOptions,
  }: {
    filterOptions?: FilterUserDto | null;
    sortOptions?: SortUserDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<LegacyUser[]> {
    const where: FindOptionsWhere<UserEntity> = {};
    if (filterOptions?.roles?.length) {
      // Filter by roleId (roles array contains objects with id property)
      const roleIds = filterOptions.roles.map((role) => String(role.id));
      if (roleIds.length > 0) {
        where.roleId = In(roleIds);
      }
    }

    const entities = await this.usersRepository.find({
      skip: (paginationOptions.page - 1) * paginationOptions.limit,
      take: paginationOptions.limit,
      where: where,
      order: sortOptions?.reduce(
        (accumulator, sort) => ({
          ...accumulator,
          [sort.orderBy]: sort.order,
        }),
        {},
      ),
    });

    return entities.map((user) => UserMapper.toDomain(user));
  }

  async findById(id: LegacyUser['id']): Promise<NullableType<LegacyUser>> {
    const entity = await this.usersRepository.findOne({
      where: { id },
    });

    return entity ? UserMapper.toDomain(entity) : null;
  }

  async findByIds(ids: LegacyUser['id'][]): Promise<LegacyUser[]> {
    const entities = await this.usersRepository.find({
      where: { id: In(ids) },
    });

    return entities.map((user) => UserMapper.toDomain(user));
  }

  async findByUsername(username: string): Promise<NullableType<LegacyUser>> {
    if (!username) return null;

    const entity = await this.usersRepository
      .createQueryBuilder('user')
      .where('LOWER(user.username) = LOWER(:username)', { username })
      .getOne();

    return entity ? UserMapper.toDomain(entity) : null;
  }

  async findByEmail(email: string): Promise<NullableType<LegacyUser>> {
    if (!email) return null;

    const entity = await this.usersRepository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .getOne();

    return entity ? UserMapper.toDomain(entity) : null;
  }

  async findByContactEmail(email: string): Promise<NullableType<LegacyUser>> {
    if (!email) return null;

    const entity = await this.usersRepository
      .createQueryBuilder('user')
      .innerJoin('user.contact', 'contact')
      .where('LOWER(contact.email) = LOWER(:email)', { email })
      .getOne();

    return entity ? UserMapper.toDomain(entity) : null;
  }

  async update(
    id: LegacyUser['id'],
    payload: Partial<LegacyUser>,
  ): Promise<LegacyUser> {
    const entity = await this.usersRepository.findOne({
      where: { id },
    });

    if (!entity) {
      throw new Error('User not found');
    }

    const updatedEntity = await this.usersRepository.save(
      this.usersRepository.create(
        UserMapper.toPersistence({
          ...UserMapper.toDomain(entity),
          ...payload,
        }),
      ),
    );

    return UserMapper.toDomain(updatedEntity);
  }

  async remove(id: LegacyUser['id']): Promise<void> {
    await this.usersRepository.softDelete(id);
  }

  async hardDelete(id: LegacyUser['id']): Promise<void> {
    await this.usersRepository.delete(id);
  }

  async countByRoleId(roleId: string): Promise<number> {
    return this.usersRepository.count({
      where: { roleId },
    });
  }
}

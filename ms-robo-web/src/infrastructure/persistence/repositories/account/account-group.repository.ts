import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountGroupEntity } from '@persistence/entities';
import {
  AccountGroupRepository,
  FindAccountGroupsOptions,
} from '../abstracts/account.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

@Injectable()
export class AccountGroupRelationalRepository
  implements AccountGroupRepository
{
  constructor(
    @InjectRepository(AccountGroupEntity)
    private readonly repository: Repository<AccountGroupEntity>,
  ) {}

  async findById(id: string): Promise<AccountGroupEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByName(name: string): Promise<AccountGroupEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findDefault(): Promise<AccountGroupEntity | null> {
    const groups = await this.repository.find({
      order: { createdAt: 'ASC' },
      take: 1,
    });
    return groups.length > 0 ? groups[0] : null;
  }

  async findAll(): Promise<AccountGroupEntity[]> {
    return this.repository.find({
      order: { name: 'ASC' },
    });
  }

  async findAllWithPagination(
    options: FindAccountGroupsOptions,
  ): Promise<AccountGroupEntity[]> {
    const { paginationOptions, filterOptions, sortOptions } = options;
    const { page, limit } = paginationOptions;

    const queryBuilder = this.repository.createQueryBuilder('accountGroup');

    // Apply filters
    if (filterOptions?.category) {
      queryBuilder.andWhere('accountGroup.category = :category', {
        category: filterOptions.category,
      });
    }
    if (filterOptions?.tradeSource) {
      queryBuilder.andWhere('accountGroup.tradeSource = :tradeSource', {
        tradeSource: filterOptions.tradeSource,
      });
    }

    // Apply sorting
    if (sortOptions && sortOptions.length > 0) {
      sortOptions.forEach((sort, index) => {
        const column = `accountGroup.${sort.orderBy}`;
        if (index === 0) {
          queryBuilder.orderBy(column, sort.order);
        } else {
          queryBuilder.addOrderBy(column, sort.order);
        }
      });
    } else {
      queryBuilder.orderBy('accountGroup.createdAt', 'DESC');
    }

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    return queryBuilder.getMany();
  }

  async create(data: Partial<AccountGroupEntity>): Promise<AccountGroupEntity> {
    return createEntity(this.repository, data);
  }

  async update(
    id: string,
    data: Partial<AccountGroupEntity>,
  ): Promise<AccountGroupEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'AccountGroup',
    );
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}

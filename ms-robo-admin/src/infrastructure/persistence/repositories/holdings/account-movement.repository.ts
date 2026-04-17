import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AccountMovementEntity, OrderStatus } from '@persistence/entities';
import {
  AccountMovementRepository,
  AccountMovementFilters,
  PaginationOptions,
  PaginatedResult,
} from '../abstracts/account-movement.repository';

@Injectable()
export class AccountMovementRelationalRepository
  implements AccountMovementRepository
{
  constructor(
    @InjectRepository(AccountMovementEntity)
    private readonly repository: Repository<AccountMovementEntity>,
  ) {}

  async findById(id: string): Promise<AccountMovementEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account', 'instrument', 'agent'],
    });
  }

  async findByTransRefCode(
    transRefCode: string,
  ): Promise<AccountMovementEntity | null> {
    return this.repository.findOne({
      where: { transRefCode },
      relations: ['account', 'instrument', 'agent'],
    });
  }

  async findByAccount(accountId: string): Promise<AccountMovementEntity[]> {
    return this.repository.find({
      where: { accountId },
      relations: ['instrument'],
      order: { lastBizDate: 'DESC' },
    });
  }

  async findByAccountWithFilters(
    filters: AccountMovementFilters,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<AccountMovementEntity>> {
    const query = this.repository
      .createQueryBuilder('movement')
      .leftJoinAndSelect('movement.account', 'account')
      .leftJoinAndSelect('movement.instrument', 'instrument')
      .leftJoinAndSelect('movement.agent', 'agent');

    this.applyMovementFilters(query, filters);

    const total = await query.getCount();

    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    const sortBy = pagination?.sortBy ?? 'lastBizDate';
    const sortOrder = pagination?.sortOrder ?? 'DESC';

    query
      .orderBy(`movement.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const data = await query.getMany();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private applyMovementFilters(
    query: ReturnType<Repository<AccountMovementEntity>['createQueryBuilder']>,
    filters: AccountMovementFilters,
  ): void {
    this.applyAccountFilter(query, filters);

    this.applyArrayOrSingleFilter(
      query,
      filters.transStatus,
      'movement.transStatus',
      'status',
      'statuses',
    );

    this.applySimpleFilters(query, filters);
    this.applyDateRangeFilter(query, filters);
  }

  private applySimpleFilters(
    query: ReturnType<Repository<AccountMovementEntity>['createQueryBuilder']>,
    filters: AccountMovementFilters,
  ): void {
    const simpleConditions: [string | undefined, string, string][] = [
      [
        filters.instrumentId,
        'movement.instrumentId = :instrumentId',
        'instrumentId',
      ],
      [filters.transCode, 'movement.transCode = :transCode', 'transCode'],
      [
        filters.tradeSource,
        'movement.tradeSource = :tradeSource',
        'tradeSource',
      ],
    ];

    for (const [value, condition, param] of simpleConditions) {
      if (value) {
        query.andWhere(condition, { [param]: value });
      }
    }
  }

  private applyDateRangeFilter(
    query: ReturnType<Repository<AccountMovementEntity>['createQueryBuilder']>,
    filters: AccountMovementFilters,
  ): void {
    if (filters.fromDate) {
      query.andWhere('movement.lastBizDate >= :fromDate', {
        fromDate: filters.fromDate,
      });
    }

    if (filters.toDate) {
      query.andWhere('movement.lastBizDate <= :toDate', {
        toDate: filters.toDate,
      });
    }
  }

  private applyAccountFilter(
    query: ReturnType<Repository<AccountMovementEntity>['createQueryBuilder']>,
    filters: AccountMovementFilters,
  ): void {
    if (filters.accountIds && filters.accountIds.length > 0) {
      query.andWhere('movement.accountId IN (:...accountIds)', {
        accountIds: filters.accountIds,
      });
    } else if (filters.accountId) {
      query.andWhere('movement.accountId = :accountId', {
        accountId: filters.accountId,
      });
    }
  }

  private applyArrayOrSingleFilter(
    query: ReturnType<Repository<AccountMovementEntity>['createQueryBuilder']>,
    value: string | string[] | undefined,
    column: string,
    singleParam: string,
    arrayParam: string,
  ): void {
    if (!value) {
      return;
    }

    if (Array.isArray(value)) {
      query.andWhere(`${column} IN (:...${arrayParam})`, {
        [arrayParam]: value,
      });
    } else {
      query.andWhere(`${column} = :${singleParam}`, {
        [singleParam]: value,
      });
    }
  }

  async findOpenOrders(accountId: string): Promise<AccountMovementEntity[]> {
    return this.repository.find({
      where: {
        accountId,
        transStatus: In([
          OrderStatus.NEW,
          OrderStatus.PENDING,
          OrderStatus.PARTIAL_FILL,
        ]),
      },
      relations: ['instrument'],
      order: { lastBizDate: 'DESC' },
    });
  }

  async findByAccountAndInstrument(
    accountId: string,
    instrumentId: string,
    transStatus?: OrderStatus | OrderStatus[],
  ): Promise<AccountMovementEntity[]> {
    const query = this.repository
      .createQueryBuilder('movement')
      .leftJoinAndSelect('movement.instrument', 'instrument')
      .where('movement.accountId = :accountId', { accountId })
      .andWhere('movement.instrumentId = :instrumentId', { instrumentId });

    this.applyArrayOrSingleFilter(
      query,
      transStatus,
      'movement.transStatus',
      'status',
      'statuses',
    );

    return query.orderBy('movement.lastBizDate', 'DESC').getMany();
  }

  async create(
    data: Partial<AccountMovementEntity>,
  ): Promise<AccountMovementEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<AccountMovementEntity>,
  ): Promise<AccountMovementEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`AccountMovement ${id} not found after update`);
    }
    return updated;
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    updatedBy: string,
    updatedIp?: string,
  ): Promise<AccountMovementEntity> {
    const updateData: Partial<AccountMovementEntity> = {
      transStatus: status,
      updatedBy,
    };

    if (updatedIp) {
      updateData.updatedIp = updatedIp;
    }

    return this.update(id, updateData);
  }
}

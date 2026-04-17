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
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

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
    if (filters.accountIds && filters.accountIds.length > 0) {
      query.andWhere('movement.accountId IN (:...accountIds)', {
        accountIds: filters.accountIds,
      });
    } else if (filters.accountId) {
      query.andWhere('movement.accountId = :accountId', {
        accountId: filters.accountId,
      });
    }

    if (filters.instrumentId) {
      query.andWhere('movement.instrumentId = :instrumentId', {
        instrumentId: filters.instrumentId,
      });
    }

    if (filters.transStatus) {
      if (Array.isArray(filters.transStatus)) {
        query.andWhere('movement.transStatus IN (:...statuses)', {
          statuses: filters.transStatus,
        });
      } else {
        query.andWhere('movement.transStatus = :status', {
          status: filters.transStatus,
        });
      }
    }

    if (filters.transCode) {
      query.andWhere('movement.transCode = :transCode', {
        transCode: filters.transCode,
      });
    }

    if (filters.tradeSource) {
      query.andWhere('movement.tradeSource = :tradeSource', {
        tradeSource: filters.tradeSource,
      });
    }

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

  async findByStatus(
    status: OrderStatus | OrderStatus[],
  ): Promise<AccountMovementEntity[]> {
    const statuses = Array.isArray(status) ? status : [status];
    return this.repository.find({
      where: { transStatus: In(statuses) },
      relations: ['instrument'],
      order: { lastBizDate: 'DESC' },
    });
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

    if (transStatus) {
      if (Array.isArray(transStatus)) {
        query.andWhere('movement.transStatus IN (:...statuses)', {
          statuses: transStatus,
        });
      } else {
        query.andWhere('movement.transStatus = :status', {
          status: transStatus,
        });
      }
    }

    return query.orderBy('movement.lastBizDate', 'DESC').getMany();
  }

  async create(
    data: Partial<AccountMovementEntity>,
  ): Promise<AccountMovementEntity> {
    return createEntity(this.repository, data);
  }

  async update(
    id: string,
    data: Partial<AccountMovementEntity>,
  ): Promise<AccountMovementEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'AccountMovement',
    );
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

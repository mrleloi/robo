import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  WithdrawRequestRepositoryPort,
  WithdrawRequestFilters,
  CreateWithdrawRequestData,
} from '@core/application/withdraw-request/ports/withdraw-request-repository.port';
import type {
  QueryOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { applyPaginationAndSort } from '@shared/utils';
import {
  createBaseRequestQueryBuilder,
  applyBaseRequestFilters,
} from '../shared/account-request-query.utils';
import { BaseAccountRequestAdapter } from '../shared/base-account-request.adapter';

@Injectable()
export class WithdrawRequestRepositoryAdapter
  extends BaseAccountRequestAdapter
  implements WithdrawRequestRepositoryPort
{
  constructor(
    @InjectRepository(AccountRequestEntity)
    repository: Repository<AccountRequestEntity>,
    @Inject(ID_GENERATOR)
    idGenerator: IdGeneratorPort,
  ) {
    super(repository, idGenerator);
  }

  async findWithFilters(
    filters: WithdrawRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    const queryBuilder = createBaseRequestQueryBuilder(this.repository);
    applyBaseRequestFilters(queryBuilder, filters);

    if (filters.requestType) {
      queryBuilder.andWhere('request.requestType = :requestType', {
        requestType: filters.requestType,
      });
    }

    // Filter by withdraw request types only
    queryBuilder.andWhere('request.requestType IN (:...withdrawTypes)', {
      withdrawTypes: [
        AccountRequestType.FUND_WITHDRAWAL,
        AccountRequestType.REQUEST_CANCELLATION,
        AccountRequestType.INVESTMENT_REDEMPTION,
      ],
    });

    return applyPaginationAndSort(
      queryBuilder,
      'request',
      options,
      'requestDate',
    );
  }

  async hasPendingRequest(
    accountId: string,
    requestType: AccountRequestType,
  ): Promise<boolean> {
    const count = await this.repository.count({
      where: {
        accountId,
        requestType,
        status: In([
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
          AccountRequestStatus.PROCESSING,
        ]),
      },
    });

    return count > 0;
  }

  async create(data: CreateWithdrawRequestData): Promise<AccountRequestEntity> {
    const id = await this.idGenerator.generate(EntityTypes.ACCOUNT_REQUEST);
    const entity = this.repository.create({
      id,
      accountId: data.accountId,
      requesterId: data.requesterId,
      requestType: data.requestType,
      requestDate: data.requestDate,
      status: data.status,
      amount: data.amount,
      currency: data.currency,
      details: data.details,
      expiresAt: data.expiresAt,
      createdBy: data.createdBy,
      createdIp: data.createdIp,
    });

    return this.repository.save(entity);
  }
}

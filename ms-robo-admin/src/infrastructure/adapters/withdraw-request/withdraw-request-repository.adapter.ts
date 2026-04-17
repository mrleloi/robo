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
  QueryOptions,
  PaginatedResult,
  WithdrawRequestFilters,
  CreateWithdrawRequestData,
  UpdateWithdrawRequestData,
} from '@core/application/withdraw-request/ports/withdraw-request-repository.port';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { BaseAccountRequestRepositoryAdapter } from '../shared/base-account-request-repository.adapter';

@Injectable()
export class WithdrawRequestRepositoryAdapter
  extends BaseAccountRequestRepositoryAdapter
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
    const queryBuilder = this.buildBaseQuery(filters);

    if (filters.requestType) {
      queryBuilder.andWhere('request.requestType = :requestType', {
        requestType: filters.requestType,
      });
    }

    queryBuilder.andWhere('request.requestType IN (:...withdrawTypes)', {
      withdrawTypes: [
        AccountRequestType.FUND_WITHDRAWAL,
        AccountRequestType.REQUEST_CANCELLATION,
        AccountRequestType.INVESTMENT_REDEMPTION,
      ],
    });

    return this.applyPagination(queryBuilder, options);
  }

  async findPendingApprovals(
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters(
      { status: AccountRequestStatus.PENDING_APPROVAL },
      options,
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

  async update(
    id: string,
    data: UpdateWithdrawRequestData,
  ): Promise<AccountRequestEntity> {
    return this.updateRequest(id, data);
  }
}

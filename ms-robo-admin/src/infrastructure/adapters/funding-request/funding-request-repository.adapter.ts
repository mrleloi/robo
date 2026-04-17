import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  FundingRequestRepositoryPort,
  QueryOptions,
  PaginatedResult,
  FundingRequestFilters,
  CreateFundingRequestData,
  UpdateFundingRequestData,
} from '@core/application/funding-request/ports/funding-request-repository.port';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { BaseAccountRequestRepositoryAdapter } from '../shared/base-account-request-repository.adapter';

@Injectable()
export class FundingRequestRepositoryAdapter
  extends BaseAccountRequestRepositoryAdapter
  implements FundingRequestRepositoryPort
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
    filters: FundingRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    const queryBuilder = this.buildBaseQuery(filters);

    queryBuilder.andWhere('request.requestType = :requestType', {
      requestType: AccountRequestType.FUND_DEPOSIT,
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

  async hasPendingRequest(accountId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: {
        accountId,
        requestType: AccountRequestType.FUND_DEPOSIT,
        status: In([
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
          AccountRequestStatus.PROCESSING,
        ]),
      },
    });

    return count > 0;
  }

  async create(data: CreateFundingRequestData): Promise<AccountRequestEntity> {
    const id = await this.idGenerator.generate(EntityTypes.ACCOUNT_REQUEST);
    const entity = this.repository.create({
      id,
      accountId: data.accountId,
      requesterId: data.requesterId,
      requestType: AccountRequestType.FUND_DEPOSIT,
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
    data: UpdateFundingRequestData,
  ): Promise<AccountRequestEntity> {
    return this.updateRequest(id, data);
  }
}

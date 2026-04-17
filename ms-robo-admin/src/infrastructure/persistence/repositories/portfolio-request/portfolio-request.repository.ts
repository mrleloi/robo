import {
  CreatePortfolioRequestData,
  PaginatedResult,
  PortfolioRequestFilters,
  PortfolioRequestRepositoryPort,
  QueryOptions,
  UpdatePortfolioRequestData,
} from '@core/application/portfolio-request/ports';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { Repository } from 'typeorm';

@Injectable()
export class PortfolioRequestRelationalRepository
  implements PortfolioRequestRepositoryPort
{
  constructor(
    @InjectRepository(AccountRequestEntity)
    private readonly repository: Repository<AccountRequestEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<AccountRequestEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account', 'requester'],
    });
  }

  async findByAccount(
    accountId: string,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters({ accountId }, options);
  }

  async findByRequester(
    requesterId: number,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters({ requesterId }, options);
  }

  async findWithFilters(
    filters: PortfolioRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    const queryBuilder = this.repository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.account', 'account')
      .leftJoinAndSelect('request.requester', 'requester');

    // Filter by portfolio request types only
    queryBuilder.andWhere('request.requestType IN (:...types)', {
      types: [
        AccountRequestType.PORTFOLIO_ASSIGNMENT,
        AccountRequestType.PORTFOLIO_CHANGE,
      ],
    });

    this.applyFilters(queryBuilder, filters);
    this.applyPagination(queryBuilder, options);

    const [data, total] = await queryBuilder.getManyAndCount();
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 20;

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private applyFilters(
    queryBuilder: ReturnType<
      Repository<AccountRequestEntity>['createQueryBuilder']
    >,
    filters: PortfolioRequestFilters,
  ): void {
    this.applyEntityFilters(queryBuilder, filters);

    this.applyArrayOrSingleFilter(
      queryBuilder,
      filters.requestType,
      'request.requestType',
      'requestType',
      'requestTypes',
    );

    this.applyArrayOrSingleFilter(
      queryBuilder,
      filters.status,
      'request.status',
      'status',
      'statuses',
    );

    this.applyDateRangeFilters(queryBuilder, filters);
  }

  private applyEntityFilters(
    queryBuilder: ReturnType<
      Repository<AccountRequestEntity>['createQueryBuilder']
    >,
    filters: PortfolioRequestFilters,
  ): void {
    if (filters.accountId) {
      queryBuilder.andWhere('request.accountId = :accountId', {
        accountId: filters.accountId,
      });
    }

    if (filters.requesterId) {
      queryBuilder.andWhere('request.requesterId = :requesterId', {
        requesterId: filters.requesterId,
      });
    }

    if (filters.targetUserId) {
      queryBuilder.andWhere(
        "request.details->>'targetUserId' = :targetUserId",
        {
          targetUserId: filters.targetUserId.toString(),
        },
      );
    }

    if (filters.initiatedBy) {
      queryBuilder.andWhere("request.details->>'initiatedBy' = :initiatedBy", {
        initiatedBy: filters.initiatedBy,
      });
    }
  }

  private applyDateRangeFilters(
    queryBuilder: ReturnType<
      Repository<AccountRequestEntity>['createQueryBuilder']
    >,
    filters: PortfolioRequestFilters,
  ): void {
    if (filters.fromDate) {
      queryBuilder.andWhere('request.requestDate >= :fromDate', {
        fromDate: filters.fromDate,
      });
    }

    if (filters.toDate) {
      queryBuilder.andWhere('request.requestDate <= :toDate', {
        toDate: filters.toDate,
      });
    }
  }

  private applyArrayOrSingleFilter(
    queryBuilder: ReturnType<
      Repository<AccountRequestEntity>['createQueryBuilder']
    >,
    value: string | string[] | undefined,
    column: string,
    singleParam: string,
    arrayParam: string,
  ): void {
    if (!value) {
      return;
    }

    if (Array.isArray(value)) {
      queryBuilder.andWhere(`${column} IN (:...${arrayParam})`, {
        [arrayParam]: value,
      });
    } else {
      queryBuilder.andWhere(`${column} = :${singleParam}`, {
        [singleParam]: value,
      });
    }
  }

  private applyPagination(
    queryBuilder: ReturnType<
      Repository<AccountRequestEntity>['createQueryBuilder']
    >,
    options?: QueryOptions,
  ): void {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 20;
    const sortBy = options?.sortBy ?? 'requestDate';
    const sortOrder = options?.sortOrder ?? 'DESC';

    queryBuilder
      .orderBy(`request.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);
  }

  async findPendingApprovals(
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters(
      {
        status: AccountRequestStatus.PENDING_APPROVAL,
      },
      options,
    );
  }

  async findPendingUserConfirmations(
    userId: number,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters(
      {
        targetUserId: userId,
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      },
      options,
    );
  }

  async hasPendingRequest(
    accountId: string,
    requestType?: AccountRequestType,
  ): Promise<boolean> {
    const pendingStatuses = [
      AccountRequestStatus.DRAFT,
      AccountRequestStatus.PENDING_USER_CONFIRMATION,
      AccountRequestStatus.PENDING_APPROVAL,
      AccountRequestStatus.APPROVED,
      AccountRequestStatus.PROCESSING,
    ];

    const queryBuilder = this.repository
      .createQueryBuilder('request')
      .where('request.accountId = :accountId', { accountId })
      .andWhere('request.status IN (:...statuses)', {
        statuses: pendingStatuses,
      })
      .andWhere('request.requestType IN (:...types)', {
        types: [
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
          AccountRequestType.PORTFOLIO_CHANGE,
        ],
      });

    if (requestType) {
      queryBuilder.andWhere('request.requestType = :requestType', {
        requestType,
      });
    }

    const count = await queryBuilder.getCount();
    return count > 0;
  }

  async countCompletedByAccount(
    accountId: string,
    requestType?: AccountRequestType,
  ): Promise<number> {
    const queryBuilder = this.repository
      .createQueryBuilder('request')
      .where('request.accountId = :accountId', { accountId })
      .andWhere('request.status = :status', {
        status: AccountRequestStatus.COMPLETED,
      })
      .andWhere('request.requestType IN (:...types)', {
        types: [
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
          AccountRequestType.PORTFOLIO_CHANGE,
        ],
      });

    if (requestType) {
      queryBuilder.andWhere('request.requestType = :requestType', {
        requestType,
      });
    }

    return queryBuilder.getCount();
  }

  async create(
    data: CreatePortfolioRequestData,
  ): Promise<AccountRequestEntity> {
    const id = await this.idGenerator.generate(EntityTypes.ACCOUNT_REQUEST);
    const entity = this.repository.create({
      id,
      accountId: data.accountId,
      requesterId: data.requesterId,
      requestType: data.requestType,
      requestDate: data.requestDate,
      status: data.status,
      details: data.details,
      expiresAt: data.expiresAt,
      createdBy: data.createdBy,
      createdIp: data.createdIp,
    });

    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: UpdatePortfolioRequestData,
  ): Promise<AccountRequestEntity> {
    const entity = await this.repository.findOneOrFail({ where: { id } });

    this.applyScalarUpdates(entity, data);
    this.applyDetailsUpdate(entity, data);

    entity.updatedBy = data.updatedBy;
    entity.updatedIp = data.updatedIp ?? null;

    return this.repository.save(entity);
  }

  private applyScalarUpdates(
    entity: AccountRequestEntity,
    data: UpdatePortfolioRequestData,
  ): void {
    const fields = [
      'status',
      'approverId',
      'approvedAt',
      'rejectionReason',
      'processedAt',
    ] as const;

    for (const field of fields) {
      if (data[field] !== undefined) {
        (entity as any)[field] = data[field];
      }
    }
  }

  private applyDetailsUpdate(
    entity: AccountRequestEntity,
    data: UpdatePortfolioRequestData,
  ): void {
    if (data.details === undefined) {
      return;
    }

    entity.details = {
      ...(entity.details as PortfolioAssignmentDetails),
      ...data.details,
    };
  }
}

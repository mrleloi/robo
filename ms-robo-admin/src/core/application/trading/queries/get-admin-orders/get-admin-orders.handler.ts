import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAdminOrdersQuery } from './get-admin-orders.query';
import {
  GetAdminOrdersResult,
  AdminOrderItem,
} from './get-admin-orders.result';
import { AccountMovementRepository } from '@persistence/repositories';
import { OrderStatus } from '@persistence/entities';

@Injectable()
@QueryHandler(GetAdminOrdersQuery)
export class GetAdminOrdersHandler
  implements IQueryHandler<GetAdminOrdersQuery, GetAdminOrdersResult>
{
  constructor(private readonly movementRepository: AccountMovementRepository) {}

  async execute(query: GetAdminOrdersQuery): Promise<GetAdminOrdersResult> {
    const filters = {
      accountId: query.accountId,
      instrumentId: query.instrumentId,
      transStatus: query.transStatus as OrderStatus | undefined,
      transCode: query.transCode,
      fromDate: query.fromDate,
      toDate: query.toDate,
    };

    const pagination = {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    };

    const result = await this.movementRepository.findByAccountWithFilters(
      filters,
      pagination,
    );

    const items: AdminOrderItem[] = result.data.map((movement) => ({
      id: movement.id,
      accountId: movement.accountId,
      instrumentId: movement.instrumentId,
      transCode: movement.transCode,
      transStatus: movement.transStatus,
      quantity: movement.quantity?.toNumber() ?? 0,
      fPrice: movement.fPrice?.toNumber() ?? 0,
      fAmount: movement.fAmount?.toNumber() ?? 0,
      bCurrency: movement.bCurrency,
      fCurrency: movement.fCurrency,
      fbCurrRate: movement.fbCurrRate?.toNumber() ?? 0,
      transRefCode: movement.transRefCode,
      eTransCode: movement.eTransCode,
      lastBizDate: movement.lastBizDate,
      remarks: movement.remarks,
      createdAt: movement.createdAt,
    }));

    return new GetAdminOrdersResult(
      items,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}

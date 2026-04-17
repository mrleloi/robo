import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetMyOrdersQuery } from './get-my-orders.query';
import { GetMyOrdersResult, OrderItem } from './get-my-orders.result';
import {
  AccountRepository,
  AccountMovementRepository,
} from '@persistence/repositories';

@Injectable()
@QueryHandler(GetMyOrdersQuery)
export class GetMyOrdersHandler
  implements IQueryHandler<GetMyOrdersQuery, GetMyOrdersResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly movementRepository: AccountMovementRepository,
  ) {}

  async execute(query: GetMyOrdersQuery): Promise<GetMyOrdersResult> {
    // Get user's accounts
    const userAccounts =
      await this.accountRepository.findByUserIdWithPortfolios(query.userId);
    const accountIds = userAccounts.map((a) => a.id);

    if (accountIds.length === 0) {
      return new GetMyOrdersResult([], 0, query.page, query.limit, 0);
    }

    // If specific account requested, verify ownership
    let filterAccountIds = accountIds;
    if (query.accountId) {
      if (!accountIds.includes(query.accountId)) {
        return new GetMyOrdersResult([], 0, query.page, query.limit, 0);
      }
      filterAccountIds = [query.accountId];
    }

    // Build filters
    const filters = {
      accountIds: filterAccountIds,
      instrumentId: query.instrumentId,
      transStatus: query.status,
      transCode: query.side?.toUpperCase(),
      fromDate: query.fromDate,
      toDate: query.toDate,
    };

    const pagination = {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    };

    // Query orders
    const result = await this.movementRepository.findByAccountWithFilters(
      filters,
      pagination,
    );

    // Map to result
    const items: OrderItem[] = result.data.map((movement) => ({
      id: movement.id,
      transRefCode: movement.transRefCode,
      accountId: movement.accountId,
      instrumentId: movement.instrumentId ?? '',
      instrumentName: movement.instrument?.name ?? '',
      instrumentSymbol: movement.instrument?.shortName ?? '',
      side: movement.transCode?.toLowerCase() ?? '',
      orderType: movement.transSubCode?.toLowerCase() ?? 'market',
      quantity: movement.quantity?.toNumber() ?? 0,
      price: movement.fPrice?.toNumber() ?? 0,
      amount: movement.fAmount?.toNumber() ?? 0,
      currency: movement.fCurrency ?? 'SGD',
      status: movement.transStatus,
      orderDate: movement.lastBizDate,
      settlementDate: movement.dueDate ?? new Date(),
      createdAt: movement.createdAt,
    }));

    return new GetMyOrdersResult(
      items,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}

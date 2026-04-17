import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetOpenOrdersQuery } from './get-open-orders.query';
import { GetOpenOrdersResult, OpenOrderItem } from './get-open-orders.result';
import {
  AccountRepository,
  AccountMovementRepository,
} from '@persistence/repositories';

@Injectable()
@QueryHandler(GetOpenOrdersQuery)
export class GetOpenOrdersHandler
  implements IQueryHandler<GetOpenOrdersQuery, GetOpenOrdersResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly movementRepository: AccountMovementRepository,
  ) {}

  async execute(query: GetOpenOrdersQuery): Promise<GetOpenOrdersResult> {
    const userAccounts =
      await this.accountRepository.findByUserIdWithPortfolios(query.userId);
    const accountIds = userAccounts.map((a) => a.id);

    if (accountIds.length === 0) {
      return new GetOpenOrdersResult([]);
    }

    const filterAccountIds = this.resolveFilterAccountIds(
      accountIds,
      query.accountId,
    );
    if (filterAccountIds.length === 0) {
      return new GetOpenOrdersResult([]);
    }

    const allOpenOrders = await this.fetchAndMapOpenOrders(
      filterAccountIds,
      userAccounts,
    );

    allOpenOrders.sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime());

    return new GetOpenOrdersResult(allOpenOrders);
  }

  private resolveFilterAccountIds(
    ownedAccountIds: string[],
    requestedAccountId?: string,
  ): string[] {
    if (!requestedAccountId) return ownedAccountIds;
    if (!ownedAccountIds.includes(requestedAccountId)) return [];
    return [requestedAccountId];
  }

  private async fetchAndMapOpenOrders(
    accountIds: string[],
    userAccounts: { id: string; name?: string | null }[],
  ): Promise<OpenOrderItem[]> {
    const allOpenOrders: OpenOrderItem[] = [];

    for (const accountId of accountIds) {
      const orders = await this.movementRepository.findOpenOrders(accountId);
      const accountName =
        userAccounts.find((a) => a.id === accountId)?.name ?? '';

      const mappedOrders = orders.map((order) =>
        this.mapToOpenOrderItem(order, accountName),
      );
      allOpenOrders.push(...mappedOrders);
    }

    return allOpenOrders;
  }

  private mapToOpenOrderItem(order: any, accountName: string): OpenOrderItem {
    return {
      id: order.id,
      transRefCode: order.transRefCode,
      accountId: order.accountId,
      accountName,
      instrumentId: order.instrumentId ?? '',
      instrumentName: order.instrument?.name ?? '',
      instrumentSymbol: order.instrument?.shortName ?? '',
      side: order.transCode?.toLowerCase() ?? '',
      orderType: order.transSubCode?.toLowerCase() ?? 'market',
      quantity: order.quantity?.toNumber() ?? 0,
      price: order.fPrice?.toNumber() ?? 0,
      amount: order.fAmount?.toNumber() ?? 0,
      currency: order.fCurrency ?? 'SGD',
      status: order.transStatus,
      orderDate: order.lastBizDate,
      settlementDate: order.dueDate ?? new Date(),
    };
  }
}

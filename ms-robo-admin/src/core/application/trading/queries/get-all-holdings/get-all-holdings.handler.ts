import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAllHoldingsQuery } from './get-all-holdings.query';
import {
  GetAllHoldingsResult,
  AllHoldingsItem,
} from './get-all-holdings.result';
import { AccountHoldingRepository } from '@persistence/repositories';

@Injectable()
@QueryHandler(GetAllHoldingsQuery)
export class GetAllHoldingsHandler
  implements IQueryHandler<GetAllHoldingsQuery, GetAllHoldingsResult>
{
  constructor(private readonly holdingRepository: AccountHoldingRepository) {}

  async execute(query: GetAllHoldingsQuery): Promise<GetAllHoldingsResult> {
    const result = await this.holdingRepository.findAllPaginated({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      accountId: query.accountId,
      instrumentId: query.instrumentId,
      tradeSource: query.tradeSource,
    });

    const items: AllHoldingsItem[] = result.data.map((holding) => ({
      id: holding.id,
      accountId: holding.accountId,
      accountName: holding.account?.name ?? null,
      instrumentId: holding.instrumentId,
      instrumentName: holding.instrument?.name ?? null,
      instrumentSymbol: holding.instrument?.shortName ?? null,
      tradeSource: holding.tradeSource,
      quantity: holding.quantity?.toNumber() ?? 0,
      fLastDonePrice: holding.fLastDonePrice?.toNumber() ?? 0,
      bLastDonePrice: holding.bLastDonePrice?.toNumber() ?? 0,
      fValue: holding.fValue?.toNumber() ?? null,
      bValue: holding.bValue?.toNumber() ?? null,
      fCurrency: holding.fCurrency,
      bCurrency: holding.bCurrency,
      fbCurrRate: holding.fbCurrRate?.toNumber() ?? 0,
      lastBizDate: holding.lastBizDate,
      createdAt: holding.createdAt,
      updatedAt: holding.updatedAt,
    }));

    return new GetAllHoldingsResult(
      items,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}

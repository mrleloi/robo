import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAdminAccountHoldingsQuery } from './get-admin-account-holdings.query';
import { GetAdminAccountHoldingsResult } from './get-admin-account-holdings.result';
import { AccountHoldingRepository } from '@persistence/repositories';
import { calculateHoldings } from '../../services/holdings-calculator.service';

@Injectable()
@QueryHandler(GetAdminAccountHoldingsQuery)
export class GetAdminAccountHoldingsHandler
  implements
    IQueryHandler<GetAdminAccountHoldingsQuery, GetAdminAccountHoldingsResult>
{
  constructor(private readonly holdingRepository: AccountHoldingRepository) {}

  async execute(
    query: GetAdminAccountHoldingsQuery,
  ): Promise<GetAdminAccountHoldingsResult> {
    // Admin bypass — no ownership check
    const holdingsWithValuation =
      await this.holdingRepository.findByAccountWithValuation(query.accountId);

    const result = calculateHoldings(holdingsWithValuation);

    return new GetAdminAccountHoldingsResult(
      query.accountId,
      result.holdings,
      result.totalMarketValue,
      result.totalCostBasis,
      result.totalUnrealizedPL,
      result.totalUnrealizedPLPercent,
      'SGD',
    );
  }
}

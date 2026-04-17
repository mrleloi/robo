import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAccountHoldingsQuery } from './get-account-holdings.query';
import { GetAccountHoldingsResult } from './get-account-holdings.result';
import {
  AccountRepository,
  AccountHoldingRepository,
} from '@persistence/repositories';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import { calculateHoldings } from '../../services/holdings-calculator.service';

@Injectable()
@QueryHandler(GetAccountHoldingsQuery)
export class GetAccountHoldingsHandler
  implements IQueryHandler<GetAccountHoldingsQuery, GetAccountHoldingsResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly holdingRepository: AccountHoldingRepository,
  ) {}

  async execute(
    query: GetAccountHoldingsQuery,
  ): Promise<GetAccountHoldingsResult> {
    // Validate user has access to the account
    const hasAccess = await this.accountRepository.isOwnedByUser(
      query.accountId,
      query.userId,
    );
    if (!hasAccess) {
      throw new AccountAccessDeniedForOrderError(query.accountId);
    }

    // Get holdings with valuation
    const holdingsWithValuation =
      await this.holdingRepository.findByAccountWithValuation(query.accountId);

    const result = calculateHoldings(holdingsWithValuation);

    return new GetAccountHoldingsResult(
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

import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import Decimal from 'decimal.js';
import { GetAccountSummaryQuery } from './get-account-summary.query';
import { GetAccountSummaryResult } from './get-account-summary.result';
import {
  AccountRepository,
  AccountHoldingRepository,
  AccountBalanceRepository,
  AccountMovementRepository,
} from '@persistence/repositories';
import {
  AccountAccessDeniedForOrderError,
  AccountNotFoundForOrderError,
} from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetAccountSummaryQuery)
export class GetAccountSummaryHandler
  implements IQueryHandler<GetAccountSummaryQuery, GetAccountSummaryResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly holdingRepository: AccountHoldingRepository,
    private readonly balanceRepository: AccountBalanceRepository,
    private readonly movementRepository: AccountMovementRepository,
  ) {}

  async execute(
    query: GetAccountSummaryQuery,
  ): Promise<GetAccountSummaryResult> {
    // Get account and validate access
    const account = await this.accountRepository.findById(query.accountId);
    if (!account) {
      throw new AccountNotFoundForOrderError(query.accountId);
    }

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

    // Calculate holdings totals
    let holdingsValue = new Decimal(0);
    let totalCostBasis = new Decimal(0);

    for (const h of holdingsWithValuation) {
      if (h.marketValue) {
        holdingsValue = holdingsValue.plus(h.marketValue);
      }
      if (h.holding.fValue) {
        totalCostBasis = totalCostBasis.plus(h.holding.fValue);
      }
    }

    // Get cash balance
    const balanceResult =
      await this.balanceRepository.getTotalBalanceInBaseCurrency(
        query.accountId,
      );
    const cashBalance = new Decimal(balanceResult.total);

    // Get open orders count
    const openOrders = await this.movementRepository.findOpenOrders(
      query.accountId,
    );

    // Calculate totals
    const totalValue = holdingsValue.plus(cashBalance);
    const totalUnrealizedPL = holdingsValue.minus(totalCostBasis);
    const totalUnrealizedPLPercent = totalCostBasis.greaterThan(0)
      ? totalUnrealizedPL.div(totalCostBasis).mul(100).toNumber()
      : null;

    return new GetAccountSummaryResult(
      query.accountId,
      account.name || '',
      totalValue.toNumber(),
      cashBalance.toNumber(),
      holdingsValue.toNumber(),
      totalCostBasis.toNumber(),
      totalUnrealizedPL.toNumber(),
      totalUnrealizedPLPercent,
      holdingsWithValuation.length,
      openOrders.length,
      'SGD',
    );
  }
}

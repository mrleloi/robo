import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAccountBalancesQuery } from './get-account-balances.query';
import {
  GetAccountBalancesResult,
  BalanceItem,
} from './get-account-balances.result';
import {
  AccountRepository,
  AccountBalanceRepository,
} from '@persistence/repositories';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetAccountBalancesQuery)
export class GetAccountBalancesHandler
  implements IQueryHandler<GetAccountBalancesQuery, GetAccountBalancesResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly balanceRepository: AccountBalanceRepository,
  ) {}

  async execute(
    query: GetAccountBalancesQuery,
  ): Promise<GetAccountBalancesResult> {
    // Validate user has access to the account
    const hasAccess = await this.accountRepository.isOwnedByUser(
      query.accountId,
      query.userId,
    );
    if (!hasAccess) {
      throw new AccountAccessDeniedForOrderError(query.accountId);
    }

    // Get latest balances
    const balances = await this.balanceRepository.findLatestByAccount(
      query.accountId,
    );

    // Map to result
    const balanceItems: BalanceItem[] = balances.map((b) => ({
      currency: b.fCurrency,
      amount: b.fAmount?.toNumber() ?? 0,
      amountInBaseCurrency: b.bAmount?.toNumber() ?? 0,
      exchangeRate:
        b.fAmount && b.bAmount && !b.fAmount.isZero()
          ? b.bAmount.div(b.fAmount).toNumber()
          : 1,
    }));

    // Calculate total in base currency
    const totalInBaseCurrency = balanceItems.reduce(
      (sum, b) => sum + b.amountInBaseCurrency,
      0,
    );

    return new GetAccountBalancesResult(
      query.accountId,
      balanceItems,
      totalInBaseCurrency,
      'SGD',
    );
  }
}

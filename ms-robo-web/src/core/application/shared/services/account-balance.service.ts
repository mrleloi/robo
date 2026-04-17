import { Inject, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { TradeSource } from '@persistence/entities/enums/holdings.enum';
import { AccountBalanceRepository } from '@persistence/repositories';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class AccountBalanceService {
  constructor(
    private readonly balanceRepository: AccountBalanceRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  /**
   * Updates or creates an account balance record with carry-forward logic.
   *
   * If a balance record exists for today, updates it by adding the amount.
   * If no record exists for today, creates a new one carrying forward previous balances.
   *
   * @param accountId - The account to update
   * @param currency - The currency code (e.g. 'SGD')
   * @param amount - The amount to add (positive for deposits, negative for withdrawals)
   */
  async updateBalance(
    accountId: string,
    currency: string,
    amount: Decimal,
  ): Promise<void> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingBalance =
      await this.balanceRepository.findByAccountAndCurrency(
        accountId,
        currency,
        TradeSource.INTERNAL,
      );

    if (
      existingBalance &&
      existingBalance.lastBizDate?.getTime() === today.getTime()
    ) {
      const newFAmount = new Decimal(
        existingBalance.fAmount?.toString() ?? '0',
      ).plus(amount);
      const newBAmount = new Decimal(
        existingBalance.bAmount?.toString() ?? '0',
      ).plus(amount);
      await this.balanceRepository.update(existingBalance.id, {
        fAmount: newFAmount as any,
        bAmount: newBAmount as any,
      });
    } else {
      const previousFAmount = new Decimal(
        existingBalance?.fAmount?.toString() ?? '0',
      );
      const previousBAmount = new Decimal(
        existingBalance?.bAmount?.toString() ?? '0',
      );
      const balanceId = await this.idGenerator.generate(
        EntityTypes.ACCOUNT_BALANCE,
      );
      await this.balanceRepository.create({
        id: balanceId,
        tradeSource: TradeSource.INTERNAL,
        accountId,
        lastBizDate: today,
        fCurrency: currency,
        bCurrency: currency,
        fbCurrRate: new Decimal(1) as any,
        fAmount: previousFAmount.plus(amount) as any,
        bAmount: previousBAmount.plus(amount) as any,
      });
    }
  }
}

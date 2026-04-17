import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountBalanceEntity, TradeSource } from '@persistence/entities';
import { AccountBalanceRepository } from '../abstracts/account-balance.repository';
import Decimal from 'decimal.js';

@Injectable()
export class AccountBalanceRelationalRepository
  implements AccountBalanceRepository
{
  constructor(
    @InjectRepository(AccountBalanceEntity)
    private readonly repository: Repository<AccountBalanceEntity>,
  ) {}

  async findById(id: string): Promise<AccountBalanceEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account'],
    });
  }

  async findByAccount(accountId: string): Promise<AccountBalanceEntity[]> {
    return this.repository.find({
      where: { accountId },
      order: { lastBizDate: 'DESC', fCurrency: 'ASC' },
    });
  }

  async findByAccountAndCurrency(
    accountId: string,
    currency: string,
    tradeSource?: TradeSource,
  ): Promise<AccountBalanceEntity | null> {
    const query = this.repository
      .createQueryBuilder('balance')
      .where('balance.accountId = :accountId', { accountId })
      .andWhere('balance.fCurrency = :currency', { currency });

    if (tradeSource) {
      query.andWhere('balance.tradeSource = :tradeSource', { tradeSource });
    }

    // Get the latest balance for this account and currency
    query.orderBy('balance.lastBizDate', 'DESC');

    return query.getOne();
  }

  async findLatestByAccount(
    accountId: string,
    tradeSource?: TradeSource,
  ): Promise<AccountBalanceEntity[]> {
    // Get the latest business date for this account
    const subQuery = this.repository
      .createQueryBuilder('sub')
      .select('MAX(sub.lastBizDate)', 'maxDate')
      .where('sub.accountId = :accountId', { accountId });

    if (tradeSource) {
      subQuery.andWhere('sub.tradeSource = :tradeSource', { tradeSource });
    }

    const query = this.repository
      .createQueryBuilder('balance')
      .where('balance.accountId = :accountId', { accountId })
      .andWhere(`balance.lastBizDate = (${subQuery.getQuery()})`)
      .setParameters({ accountId, tradeSource });

    if (tradeSource) {
      query.andWhere('balance.tradeSource = :tradeSource', { tradeSource });
    }

    return query.orderBy('balance.fCurrency', 'ASC').getMany();
  }

  async getTotalBalanceInBaseCurrency(
    accountId: string,
  ): Promise<{ total: string; currency: string }> {
    // Get latest balances and sum up the base currency amounts
    const balances = await this.findLatestByAccount(accountId);

    if (balances.length === 0) {
      return { total: '0', currency: 'SGD' };
    }

    // Sum up all base currency amounts
    let total = new Decimal(0);
    let baseCurrency = 'SGD'; // Default base currency

    for (const balance of balances) {
      if (balance.bAmount) {
        total = total.plus(balance.bAmount);
      }
      // Use the base currency from the first balance
      if (balance.bCurrency) {
        baseCurrency = balance.bCurrency;
      }
    }

    return {
      total: total.toString(),
      currency: baseCurrency,
    };
  }

  async create(
    data: Partial<AccountBalanceEntity>,
  ): Promise<AccountBalanceEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<AccountBalanceEntity>,
  ): Promise<AccountBalanceEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`AccountBalance ${id} not found after update`);
    }
    return updated;
  }

  async upsertSnapshot(data: Partial<AccountBalanceEntity>): Promise<void> {
    await this.repository.upsert(data, {
      conflictPaths: ['tradeSource', 'accountId', 'lastBizDate', 'fCurrency'],
    });
  }
}

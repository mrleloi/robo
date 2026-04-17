import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { CurrencyRateEntity } from '@persistence/entities';
import { CurrencyRateRepository } from '../abstracts/instrument.repository';

@Injectable()
export class CurrencyRateRelationalRepository
  implements CurrencyRateRepository
{
  constructor(
    @InjectRepository(CurrencyRateEntity)
    private readonly repository: Repository<CurrencyRateEntity>,
  ) {}

  async findByPair(
    fromCurrency: string,
    toCurrency: string,
    effectiveDate: Date,
    tradeSource?: string,
  ): Promise<CurrencyRateEntity | null> {
    const query = this.repository
      .createQueryBuilder('rate')
      .where('rate.fromCurrency = :fromCurrency', { fromCurrency })
      .andWhere('rate.toCurrency = :toCurrency', { toCurrency })
      .andWhere('rate.effectiveDate = :effectiveDate', { effectiveDate });

    if (tradeSource) {
      query.andWhere('rate.tradeSource = :tradeSource', { tradeSource });
    }

    return query.getOne();
  }

  async findLatestByPair(
    fromCurrency: string,
    toCurrency: string,
    tradeSource?: string,
  ): Promise<CurrencyRateEntity | null> {
    const query = this.repository
      .createQueryBuilder('rate')
      .where('rate.fromCurrency = :fromCurrency', { fromCurrency })
      .andWhere('rate.toCurrency = :toCurrency', { toCurrency })
      .orderBy('rate.effectiveDate', 'DESC');

    if (tradeSource) {
      query.andWhere('rate.tradeSource = :tradeSource', { tradeSource });
    }

    return query.getOne();
  }

  async findByDateRange(
    fromCurrency: string,
    toCurrency: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<CurrencyRateEntity[]> {
    return this.repository.find({
      where: {
        fromCurrency,
        toCurrency,
        effectiveDate: Between(fromDate, toDate),
      },
      order: { effectiveDate: 'ASC' },
    });
  }

  async create(data: Partial<CurrencyRateEntity>): Promise<CurrencyRateEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async createMany(
    data: Partial<CurrencyRateEntity>[],
  ): Promise<CurrencyRateEntity[]> {
    const entities = this.repository.create(data);
    return this.repository.save(entities);
  }
}

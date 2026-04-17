import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AccountHoldingEntity,
  PriceEntity,
  TradeSource,
} from '@persistence/entities';
import {
  AccountHoldingRepository,
  HoldingWithValuation,
} from '../abstracts/account-holding.repository';
import Decimal from 'decimal.js';

@Injectable()
export class AccountHoldingRelationalRepository
  implements AccountHoldingRepository
{
  constructor(
    @InjectRepository(AccountHoldingEntity)
    private readonly repository: Repository<AccountHoldingEntity>,
    @InjectRepository(PriceEntity)
    private readonly priceRepository: Repository<PriceEntity>,
  ) {}

  async findById(id: string): Promise<AccountHoldingEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account', 'instrument'],
    });
  }

  async findByAccount(accountId: string): Promise<AccountHoldingEntity[]> {
    return this.repository.find({
      where: { accountId },
      relations: ['instrument'],
      order: { lastBizDate: 'DESC' },
    });
  }

  async findByAccountAndInstrument(
    accountId: string,
    instrumentId: string,
    tradeSource?: TradeSource,
  ): Promise<AccountHoldingEntity | null> {
    const query = this.repository
      .createQueryBuilder('holding')
      .where('holding.accountId = :accountId', { accountId })
      .andWhere('holding.instrumentId = :instrumentId', { instrumentId });

    if (tradeSource) {
      query.andWhere('holding.tradeSource = :tradeSource', { tradeSource });
    }

    return query.getOne();
  }

  async findByInstrument(
    instrumentId: string,
  ): Promise<AccountHoldingEntity[]> {
    return this.repository.find({
      where: { instrumentId },
      relations: ['account'],
      order: { lastBizDate: 'DESC' },
    });
  }

  async findAll(options?: {
    skip?: number;
    take?: number;
    accountId?: string;
    instrumentId?: string;
    tradeSource?: TradeSource;
  }): Promise<AccountHoldingEntity[]> {
    const query = this.repository
      .createQueryBuilder('holding')
      .leftJoinAndSelect('holding.account', 'account')
      .leftJoinAndSelect('holding.instrument', 'instrument');

    if (options?.accountId) {
      query.andWhere('holding.accountId = :accountId', {
        accountId: options.accountId,
      });
    }

    if (options?.instrumentId) {
      query.andWhere('holding.instrumentId = :instrumentId', {
        instrumentId: options.instrumentId,
      });
    }

    if (options?.tradeSource) {
      query.andWhere('holding.tradeSource = :tradeSource', {
        tradeSource: options.tradeSource,
      });
    }

    if (options?.skip) {
      query.skip(options.skip);
    }

    if (options?.take) {
      query.take(options.take);
    }

    return query.orderBy('holding.lastBizDate', 'DESC').getMany();
  }

  async findAllPaginated(options: {
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    accountId?: string;
    instrumentId?: string;
    tradeSource?: TradeSource;
  }): Promise<{
    data: AccountHoldingEntity[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query = this.repository
      .createQueryBuilder('holding')
      .leftJoinAndSelect('holding.account', 'account')
      .leftJoinAndSelect('holding.instrument', 'instrument');

    if (options.accountId) {
      query.andWhere('holding.accountId = :accountId', {
        accountId: options.accountId,
      });
    }

    if (options.instrumentId) {
      query.andWhere('holding.instrumentId = :instrumentId', {
        instrumentId: options.instrumentId,
      });
    }

    if (options.tradeSource) {
      query.andWhere('holding.tradeSource = :tradeSource', {
        tradeSource: options.tradeSource,
      });
    }

    const sortBy = options.sortBy ?? 'lastBizDate';
    const sortOrder = options.sortOrder ?? 'DESC';
    query.orderBy(`holding.${sortBy}`, sortOrder);

    const page = options.page;
    const limit = options.limit;
    query.skip((page - 1) * limit).take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(
    data: Partial<AccountHoldingEntity>,
  ): Promise<AccountHoldingEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async createMany(
    data: Partial<AccountHoldingEntity>[],
  ): Promise<AccountHoldingEntity[]> {
    const entities = this.repository.create(data);
    return this.repository.save(entities);
  }

  async update(
    id: string,
    data: Partial<AccountHoldingEntity>,
  ): Promise<AccountHoldingEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`AccountHolding ${id} not found after update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findByAccountWithValuation(
    accountId: string,
  ): Promise<HoldingWithValuation[]> {
    // Get all holdings for the account
    const holdings = await this.repository.find({
      where: { accountId },
      relations: ['instrument'],
      order: { lastBizDate: 'DESC' },
    });

    if (holdings.length === 0) {
      return [];
    }

    // Get unique instrument IDs
    const instrumentIds = [...new Set(holdings.map((h) => h.instrumentId))];

    // Get latest prices for all instruments in a single query
    const latestPrices = await Promise.all(
      instrumentIds.map(async (instrumentId) => {
        const price = await this.priceRepository.findOne({
          where: { instrumentId },
          order: { tradeDate: 'DESC' },
        });
        return { instrumentId, price };
      }),
    );

    // Create a map for quick lookup
    const priceMap = new Map<string, PriceEntity | null>();
    latestPrices.forEach(({ instrumentId, price }) => {
      priceMap.set(instrumentId, price);
    });

    // Calculate valuations
    return holdings.map((holding) => {
      const latestPriceEntity = priceMap.get(holding.instrumentId);
      const latestPrice = latestPriceEntity?.closingPrice ?? null;

      let marketValue: Decimal | null = null;
      let unrealizedPL: Decimal | null = null;
      let unrealizedPLPercent: number | null = null;

      if (latestPrice && holding.quantity) {
        // Market value = quantity * latest price
        marketValue = new Decimal(holding.quantity).mul(latestPrice);

        // Cost basis = quantity * last done price (from holding)
        if (holding.fLastDonePrice) {
          const costBasis = new Decimal(holding.quantity).mul(
            holding.fLastDonePrice,
          );
          unrealizedPL = marketValue.minus(costBasis);

          if (!costBasis.isZero()) {
            unrealizedPLPercent = unrealizedPL
              .div(costBasis)
              .mul(100)
              .toNumber();
          }
        }
      }

      return {
        holding,
        latestPrice,
        marketValue,
        unrealizedPL,
        unrealizedPLPercent,
      };
    });
  }

  async getTotalHoldingsValue(
    accountId: string,
  ): Promise<{ total: string; currency: string }> {
    const holdings = await this.findByAccount(accountId);

    if (holdings.length === 0) {
      return { total: '0', currency: 'SGD' };
    }

    // Sum up all base currency values
    let total = new Decimal(0);
    let baseCurrency = 'SGD';

    for (const holding of holdings) {
      if (holding.bValue) {
        total = total.plus(holding.bValue);
      }
      if (holding.bCurrency) {
        baseCurrency = holding.bCurrency;
      }
    }

    return {
      total: total.toString(),
      currency: baseCurrency,
    };
  }

  async upsertSnapshot(data: Partial<AccountHoldingEntity>): Promise<void> {
    await this.repository.upsert(data, {
      conflictPaths: [
        'tradeSource',
        'accountId',
        'lastBizDate',
        'instrumentId',
      ],
    });
  }
}

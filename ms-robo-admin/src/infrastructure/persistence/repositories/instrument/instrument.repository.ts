import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  InstrumentEntity,
  AssetClass,
  Market,
  EntityStatus,
} from '@persistence/entities';
import { InstrumentRepository } from '../abstracts/instrument.repository';

@Injectable()
export class InstrumentRelationalRepository implements InstrumentRepository {
  constructor(
    @InjectRepository(InstrumentEntity)
    private readonly repository: Repository<InstrumentEntity>,
  ) {}

  async findById(id: string): Promise<InstrumentEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByTicker(ticker: string): Promise<InstrumentEntity | null> {
    return this.repository.findOne({
      where: { ticker },
    });
  }

  async findByIsin(isin: string): Promise<InstrumentEntity | null> {
    return this.repository.findOne({
      where: { isin },
    });
  }

  async findByAssetClass(assetClass: AssetClass): Promise<InstrumentEntity[]> {
    return this.repository.find({
      where: { assetClass },
      order: { name: 'ASC' },
    });
  }

  async findByMarket(market: Market): Promise<InstrumentEntity[]> {
    return this.repository.find({
      where: { market },
      order: { name: 'ASC' },
    });
  }

  async search(query: string, limit: number = 20): Promise<InstrumentEntity[]> {
    return this.repository
      .createQueryBuilder('instrument')
      .where(
        '(instrument.ticker ILIKE :query OR instrument.name ILIKE :query OR instrument.shortName ILIKE :query)',
        { query: `%${query}%` },
      )
      .take(limit)
      .getMany();
  }

  async findAll(options?: {
    skip?: number;
    take?: number;
    assetClass?: AssetClass;
    market?: Market;
    status?: EntityStatus;
    search?: string;
  }): Promise<InstrumentEntity[]> {
    const query = this.repository.createQueryBuilder('instrument');
    this.applyFilters(query, options);

    if (options?.skip) {
      query.skip(options.skip);
    }

    if (options?.take) {
      query.take(options.take);
    }

    return query.orderBy('instrument.name', 'ASC').getMany();
  }

  async create(data: Partial<InstrumentEntity>): Promise<InstrumentEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<InstrumentEntity>,
  ): Promise<InstrumentEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Instrument ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async count(options?: {
    assetClass?: AssetClass;
    market?: Market;
    status?: EntityStatus;
    search?: string;
  }): Promise<number> {
    const query = this.repository.createQueryBuilder('instrument');
    this.applyFilters(query, options);
    return query.getCount();
  }

  async createMany(
    data: Partial<InstrumentEntity>[],
  ): Promise<InstrumentEntity[]> {
    const entities = this.repository.create(data);
    return this.repository.save(entities);
  }

  async findByTickerOrIsin(
    ticker?: string,
    isin?: string,
  ): Promise<InstrumentEntity | null> {
    if (!ticker && !isin) {
      return null;
    }

    const query = this.repository.createQueryBuilder('instrument');

    if (ticker && isin) {
      query.where('instrument.ticker = :ticker OR instrument.isin = :isin', {
        ticker,
        isin,
      });
    } else if (ticker) {
      query.where('instrument.ticker = :ticker', { ticker });
    } else if (isin) {
      query.where('instrument.isin = :isin', { isin });
    }

    return query.getOne();
  }

  private applyFilters(
    query: import('typeorm').SelectQueryBuilder<InstrumentEntity>,
    options?: {
      assetClass?: AssetClass;
      market?: Market;
      status?: EntityStatus;
      search?: string;
    },
  ): void {
    if (options?.assetClass) {
      query.andWhere('instrument.assetClass = :assetClass', {
        assetClass: options.assetClass,
      });
    }

    if (options?.market) {
      query.andWhere('instrument.market = :market', {
        market: options.market,
      });
    }

    if (options?.status) {
      query.andWhere('instrument.status = :status', {
        status: options.status,
      });
    }

    if (options?.search) {
      query.andWhere(
        '(instrument.ticker ILIKE :search OR instrument.name ILIKE :search OR instrument.shortName ILIKE :search)',
        { search: `%${options.search}%` },
      );
    }
  }

  async hasRelatedRecords(id: string): Promise<{
    prices: number;
    holdings: number;
    movements: number;
    portfolioDetails: number;
  }> {
    const manager = this.repository.manager;

    const [prices, holdings, movements, portfolioDetails] = await Promise.all([
      manager.query(
        'SELECT COUNT(*) as count FROM prices WHERE instrument_id = $1',
        [id],
      ),
      manager.query(
        'SELECT COUNT(*) as count FROM account_holdings WHERE instrument_id = $1',
        [id],
      ),
      manager.query(
        'SELECT COUNT(*) as count FROM account_movements WHERE instrument_id = $1',
        [id],
      ),
      manager.query(
        'SELECT COUNT(*) as count FROM portfolio_details WHERE instrument_id = $1',
        [id],
      ),
    ]);

    return {
      prices: parseInt(prices[0]?.count ?? '0', 10),
      holdings: parseInt(holdings[0]?.count ?? '0', 10),
      movements: parseInt(movements[0]?.count ?? '0', 10),
      portfolioDetails: parseInt(portfolioDetails[0]?.count ?? '0', 10),
    };
  }
}

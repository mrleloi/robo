import {
  InstrumentEntity,
  PriceEntity,
  CurrencyRateEntity,
  AssetClass,
  Market,
  TradeSource,
  EntityStatus,
} from '@persistence/entities';

/**
 * Abstract repository for Instrument entities.
 */
export abstract class InstrumentRepository {
  abstract findById(id: string): Promise<InstrumentEntity | null>;
  abstract findByTicker(ticker: string): Promise<InstrumentEntity | null>;
  abstract findByIsin(isin: string): Promise<InstrumentEntity | null>;
  abstract findByAssetClass(
    assetClass: AssetClass,
  ): Promise<InstrumentEntity[]>;
  abstract findByMarket(market: Market): Promise<InstrumentEntity[]>;
  abstract search(query: string, limit?: number): Promise<InstrumentEntity[]>;
  abstract findAll(options?: {
    skip?: number;
    take?: number;
    assetClass?: AssetClass;
    market?: Market;
    status?: EntityStatus;
    search?: string;
  }): Promise<InstrumentEntity[]>;
  abstract create(data: Partial<InstrumentEntity>): Promise<InstrumentEntity>;
  abstract update(
    id: string,
    data: Partial<InstrumentEntity>,
  ): Promise<InstrumentEntity>;
  abstract softDelete(id: string): Promise<void>;
  abstract count(options?: {
    assetClass?: AssetClass;
    market?: Market;
    status?: EntityStatus;
    search?: string;
  }): Promise<number>;
  abstract createMany(
    data: Partial<InstrumentEntity>[],
  ): Promise<InstrumentEntity[]>;
  abstract findByTickerOrIsin(
    ticker?: string,
    isin?: string,
  ): Promise<InstrumentEntity | null>;
  abstract hasRelatedRecords(id: string): Promise<{
    prices: number;
    holdings: number;
    movements: number;
    portfolioDetails: number;
  }>;
}

/**
 * Abstract repository for Price entities.
 */
export abstract class PriceRepository {
  abstract findByInstrumentAndDate(
    instrumentId: string,
    tradeDate: Date,
  ): Promise<PriceEntity | null>;
  abstract findLatestByInstrument(
    instrumentId: string,
  ): Promise<PriceEntity | null>;
  abstract findByInstrumentDateRange(
    instrumentId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<PriceEntity[]>;
  abstract create(data: Partial<PriceEntity>): Promise<PriceEntity>;
  abstract createMany(data: Partial<PriceEntity>[]): Promise<PriceEntity[]>;
  abstract update(id: string, data: Partial<PriceEntity>): Promise<PriceEntity>;
}

/**
 * Abstract repository for CurrencyRate entities.
 */
export abstract class CurrencyRateRepository {
  abstract findByPair(
    fromCurrency: string,
    toCurrency: string,
    effectiveDate: Date,
    tradeSource?: TradeSource,
  ): Promise<CurrencyRateEntity | null>;
  abstract findLatestByPair(
    fromCurrency: string,
    toCurrency: string,
    tradeSource?: TradeSource,
  ): Promise<CurrencyRateEntity | null>;
  abstract findByDateRange(
    fromCurrency: string,
    toCurrency: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<CurrencyRateEntity[]>;
  abstract create(
    data: Partial<CurrencyRateEntity>,
  ): Promise<CurrencyRateEntity>;
  abstract createMany(
    data: Partial<CurrencyRateEntity>[],
  ): Promise<CurrencyRateEntity[]>;
}

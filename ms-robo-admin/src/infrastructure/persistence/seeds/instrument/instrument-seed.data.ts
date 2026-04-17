/**
 * Seed data for Instruments (Financial Securities).
 * Contains ETFs, funds, and cash instruments for portfolio allocation.
 */

import {
  AssetClass,
  InstrumentType,
  Market,
} from '@persistence/entities/enums/instrument.enum';
import { RiskLevel } from '@persistence/entities/enums';

export interface InstrumentSeedData {
  isin: string;
  name: string;
  shortName: string;
  ticker: string | null;
  assetClass: AssetClass;
  market: Market;
  productType: InstrumentType | null;
  currency: string;
  riskLevel: RiskLevel;
}

export const instrumentSeedData: InstrumentSeedData[] = [
  // ============================================================================
  // EQUITY ETFs
  // ============================================================================
  {
    isin: 'AU000000VAS1',
    name: 'VANGUARD AUST SHARES IDX ETF',
    shortName: 'VAS AU',
    ticker: 'VAS',
    assetClass: AssetClass.EQUITY,
    market: Market.ASX,
    productType: InstrumentType.ETF,
    currency: 'AUD',
    riskLevel: RiskLevel.MEDIUM,
  },
  {
    isin: 'CA46430J1012',
    name: 'ISHARES CORE S&P/TSX CAPPED',
    shortName: 'XIC CA',
    ticker: 'XIC',
    assetClass: AssetClass.EQUITY,
    market: Market.TSX,
    productType: InstrumentType.ETF,
    currency: 'CAD',
    riskLevel: RiskLevel.MEDIUM,
  },
  {
    isin: 'JP3027630007',
    name: 'NEXT FUNDS TOPIX ETF',
    shortName: 'TOPIX ETF',
    ticker: '1306',
    assetClass: AssetClass.EQUITY,
    market: Market.TSE,
    productType: InstrumentType.ETF,
    currency: 'JPY',
    riskLevel: RiskLevel.MEDIUM,
  },
  {
    isin: 'IE00BKM4GZ66',
    name: 'ISHARES CORE EM IMI ACC',
    shortName: 'EIMI',
    ticker: 'EIMI',
    assetClass: AssetClass.EQUITY,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.HIGH,
  },
  {
    isin: 'IE00B3XXRP09',
    name: 'VANG S&P500 USDD',
    shortName: 'VUSD',
    ticker: 'VUSD',
    assetClass: AssetClass.EQUITY,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.MEDIUM,
  },
  {
    isin: 'IE00B945VV12',
    name: 'VANG FTSE EUR EURD',
    shortName: 'VEUR',
    ticker: 'VEUR',
    assetClass: AssetClass.EQUITY,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'EUR',
    riskLevel: RiskLevel.MEDIUM,
  },

  // ============================================================================
  // BOND / FIXED INCOME ETFs
  // ============================================================================
  {
    isin: 'IE00B4PY7Y77',
    name: 'ISHARES USD HY CORP USD DIST',
    shortName: 'IHYU',
    ticker: 'IHYU',
    assetClass: AssetClass.BOND,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.HIGH,
  },
  {
    isin: 'IE00B44CGS96',
    name: 'ISHARES US AGG BND USD DIST',
    shortName: 'IUAG',
    ticker: 'IUAG',
    assetClass: AssetClass.BOND,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.LOW,
  },
  {
    isin: 'IE00B5M4WH52',
    name: 'ISHARES JPM EM LCL GOV BND',
    shortName: 'SEML',
    ticker: 'SEML',
    assetClass: AssetClass.BOND,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.MEDIUM,
  },
  {
    isin: 'IE00B66F4759',
    name: 'ISHARES EURO HY CORP',
    shortName: 'IHYG',
    ticker: 'IHYG',
    assetClass: AssetClass.BOND,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'EUR',
    riskLevel: RiskLevel.HIGH,
  },
  {
    isin: 'IE0032895942',
    name: 'ISHARES USD CORP BOND USD D',
    shortName: 'LQDE',
    ticker: 'LQDE',
    assetClass: AssetClass.BOND,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.MEDIUM,
  },
  {
    isin: 'IE00B2NPKV68',
    name: 'ISHARES JPM USD EM BND USD D',
    shortName: 'IEMB',
    ticker: 'IEMB',
    assetClass: AssetClass.BOND,
    market: Market.ISE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.MEDIUM,
  },

  // ============================================================================
  // COMMODITY ETFs
  // ============================================================================
  {
    isin: 'US4642852044',
    name: 'ISHARES GOLD TRUST',
    shortName: 'IAU',
    ticker: 'IAU',
    assetClass: AssetClass.COMMODITY,
    market: Market.NYSE,
    productType: InstrumentType.ETF,
    currency: 'USD',
    riskLevel: RiskLevel.MEDIUM,
  },

  // ============================================================================
  // CASH
  // ============================================================================
  {
    isin: 'SGD',
    name: 'SGD Cash',
    shortName: 'SGD Cash',
    ticker: null,
    assetClass: AssetClass.CASH,
    market: Market.SGX,
    productType: null,
    currency: 'SGD',
    riskLevel: RiskLevel.LOW,
  },
];

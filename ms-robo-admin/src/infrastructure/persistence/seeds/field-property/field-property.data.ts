/**
 * Seed data for FieldProperty lookup tables.
 * Aligned with UTrade Robo MstFieldProperty schema.
 *
 * Types:
 * - AssetClass: Type of financial instrument
 * - Market: Stock exchange or trading venue
 * - RiskLevel: Risk assessment levels
 * - Status: General status values
 * - TransactionType: Types of transactions
 * - Currency: Currency codes
 * - MovementType: Account movement types
 * - HoldingStatus: Status of holdings
 * - AccountType: Types of accounts
 * - ClientType: Types of clients
 * - CorporateActionType: Types of corporate actions
 * - OrderStatus: Trading order statuses
 */

interface FieldPropertySeed {
  code: string;
  type: string;
  value: string;
  description: string | null;
  sequence: number;
  isDefault: boolean;
}

export const fieldPropertySeedData: FieldPropertySeed[] = [
  // ============================================================================
  // ASSET CLASS - Types of financial instruments
  // ============================================================================
  {
    code: 'AC_EQ',
    type: 'AssetClass',
    value: 'Equity',
    description: 'Common stocks and shares',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'AC_BD',
    type: 'AssetClass',
    value: 'Bond',
    description:
      'Fixed income securities including government and corporate bonds',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'AC_FD',
    type: 'AssetClass',
    value: 'Fund',
    description: 'Mutual funds, ETFs, and other pooled investment vehicles',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'AC_CA',
    type: 'AssetClass',
    value: 'Cash',
    description: 'Cash and cash equivalents',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'AC_FX',
    type: 'AssetClass',
    value: 'Forex',
    description: 'Foreign exchange',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'AC_DP',
    type: 'AssetClass',
    value: 'Deposit',
    description: 'Fixed deposits and time deposits',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'AC_ST',
    type: 'AssetClass',
    value: 'Structured',
    description: 'Structured products and derivatives',
    sequence: 7,
    isDefault: false,
  },
  {
    code: 'AC_CM',
    type: 'AssetClass',
    value: 'Commodity',
    description: 'Commodities including precious metals',
    sequence: 8,
    isDefault: false,
  },

  // ============================================================================
  // MARKET - Stock exchanges and trading venues
  // ============================================================================
  {
    code: 'MKT_SGX',
    type: 'Market',
    value: 'SGX',
    description: 'Singapore Exchange',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'MKT_NYSE',
    type: 'Market',
    value: 'NYSE',
    description: 'New York Stock Exchange',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'MKT_NASDAQ',
    type: 'Market',
    value: 'NASDAQ',
    description:
      'National Association of Securities Dealers Automated Quotations',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'MKT_HKEX',
    type: 'Market',
    value: 'HKEX',
    description: 'Hong Kong Exchanges and Clearing',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'MKT_LSE',
    type: 'Market',
    value: 'LSE',
    description: 'London Stock Exchange',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'MKT_TSE',
    type: 'Market',
    value: 'TSE',
    description: 'Tokyo Stock Exchange',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'MKT_ASX',
    type: 'Market',
    value: 'ASX',
    description: 'Australian Securities Exchange',
    sequence: 7,
    isDefault: false,
  },
  {
    code: 'MKT_TSX',
    type: 'Market',
    value: 'TSX',
    description: 'Toronto Stock Exchange',
    sequence: 8,
    isDefault: false,
  },
  {
    code: 'MKT_ISE',
    type: 'Market',
    value: 'ISE',
    description: 'Irish Stock Exchange / Euronext Dublin',
    sequence: 9,
    isDefault: false,
  },

  // ============================================================================
  // RISK LEVEL - Risk assessment levels for portfolios and investors
  // ============================================================================
  {
    code: 'RL_LOW',
    type: 'RiskLevel',
    value: 'Low',
    description: 'Conservative risk profile, prioritizes capital preservation',
    sequence: 1,
    isDefault: false,
  },
  {
    code: 'RL_MED',
    type: 'RiskLevel',
    value: 'Medium',
    description: 'Balanced risk profile, moderate growth with some risk',
    sequence: 2,
    isDefault: true,
  },
  {
    code: 'RL_HIGH',
    type: 'RiskLevel',
    value: 'High',
    description: 'Aggressive risk profile, prioritizes growth over stability',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'RL_VHIGH',
    type: 'RiskLevel',
    value: 'Very High',
    description: 'Speculative risk profile, maximum growth potential',
    sequence: 4,
    isDefault: false,
  },

  // ============================================================================
  // STATUS - General status values
  // ============================================================================
  {
    code: 'ST_ACT',
    type: 'Status',
    value: 'Active',
    description: 'Active and operational',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'ST_INA',
    type: 'Status',
    value: 'Inactive',
    description: 'Temporarily inactive',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'ST_PEN',
    type: 'Status',
    value: 'Pending',
    description: 'Awaiting approval or processing',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'ST_SUS',
    type: 'Status',
    value: 'Suspended',
    description: 'Suspended from operations',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'ST_CLS',
    type: 'Status',
    value: 'Closed',
    description: 'Permanently closed',
    sequence: 5,
    isDefault: false,
  },

  // ============================================================================
  // TRANSACTION TYPE - Types of financial transactions
  // ============================================================================
  {
    code: 'TT_BUY',
    type: 'TransactionType',
    value: 'Buy',
    description: 'Purchase of securities',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'TT_SEL',
    type: 'TransactionType',
    value: 'Sell',
    description: 'Sale of securities',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'TT_DIV',
    type: 'TransactionType',
    value: 'Dividend',
    description: 'Dividend payment received',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'TT_INT',
    type: 'TransactionType',
    value: 'Interest',
    description: 'Interest payment received',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'TT_TRF',
    type: 'TransactionType',
    value: 'Transfer',
    description: 'Transfer between accounts',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'TT_DEP',
    type: 'TransactionType',
    value: 'Deposit',
    description: 'Cash deposit',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'TT_WDR',
    type: 'TransactionType',
    value: 'Withdrawal',
    description: 'Cash withdrawal',
    sequence: 7,
    isDefault: false,
  },
  {
    code: 'TT_FEE',
    type: 'TransactionType',
    value: 'Fee',
    description: 'Fee charged',
    sequence: 8,
    isDefault: false,
  },
  {
    code: 'TT_TAX',
    type: 'TransactionType',
    value: 'Tax',
    description: 'Tax payment',
    sequence: 9,
    isDefault: false,
  },

  // ============================================================================
  // CURRENCY - Currency codes (ISO 4217)
  // ============================================================================
  {
    code: 'CCY_SGD',
    type: 'Currency',
    value: 'SGD',
    description: 'Singapore Dollar',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'CCY_USD',
    type: 'Currency',
    value: 'USD',
    description: 'United States Dollar',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'CCY_EUR',
    type: 'Currency',
    value: 'EUR',
    description: 'Euro',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'CCY_GBP',
    type: 'Currency',
    value: 'GBP',
    description: 'British Pound Sterling',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'CCY_JPY',
    type: 'Currency',
    value: 'JPY',
    description: 'Japanese Yen',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'CCY_HKD',
    type: 'Currency',
    value: 'HKD',
    description: 'Hong Kong Dollar',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'CCY_AUD',
    type: 'Currency',
    value: 'AUD',
    description: 'Australian Dollar',
    sequence: 7,
    isDefault: false,
  },
  {
    code: 'CCY_CNY',
    type: 'Currency',
    value: 'CNY',
    description: 'Chinese Yuan Renminbi',
    sequence: 8,
    isDefault: false,
  },
  {
    code: 'CCY_CAD',
    type: 'Currency',
    value: 'CAD',
    description: 'Canadian Dollar',
    sequence: 9,
    isDefault: false,
  },

  // ============================================================================
  // MOVEMENT TYPE - Account movement types
  // ============================================================================
  {
    code: 'MT_CR',
    type: 'MovementType',
    value: 'Credit',
    description: 'Credit to account',
    sequence: 1,
    isDefault: false,
  },
  {
    code: 'MT_DR',
    type: 'MovementType',
    value: 'Debit',
    description: 'Debit from account',
    sequence: 2,
    isDefault: false,
  },

  // ============================================================================
  // HOLDING STATUS - Status of holdings
  // ============================================================================
  {
    code: 'HS_ACT',
    type: 'HoldingStatus',
    value: 'Active',
    description: 'Active holding',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'HS_SLD',
    type: 'HoldingStatus',
    value: 'Sold',
    description: 'Holding has been sold',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'HS_TRF',
    type: 'HoldingStatus',
    value: 'Transferred',
    description: 'Holding has been transferred',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'HS_MAT',
    type: 'HoldingStatus',
    value: 'Matured',
    description: 'Holding has matured',
    sequence: 4,
    isDefault: false,
  },

  // ============================================================================
  // ACCOUNT TYPE - Types of accounts
  // ============================================================================
  {
    code: 'AT_TRD',
    type: 'AccountType',
    value: 'Trading',
    description: 'Trading account for securities',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'AT_CSH',
    type: 'AccountType',
    value: 'Cash',
    description: 'Cash account',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'AT_CPF',
    type: 'AccountType',
    value: 'CPF',
    description: 'Central Provident Fund investment account',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'AT_SRS',
    type: 'AccountType',
    value: 'SRS',
    description: 'Supplementary Retirement Scheme account',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'AT_MRG',
    type: 'AccountType',
    value: 'Margin',
    description: 'Margin trading account',
    sequence: 5,
    isDefault: false,
  },

  // ============================================================================
  // CLIENT TYPE - Types of clients
  // ============================================================================
  {
    code: 'CT_IND',
    type: 'ClientType',
    value: 'Individual',
    description: 'Individual retail client',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'CT_JNT',
    type: 'ClientType',
    value: 'Joint',
    description: 'Joint account holders',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'CT_CRP',
    type: 'ClientType',
    value: 'Corporate',
    description: 'Corporate/institutional client',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'CT_TRT',
    type: 'ClientType',
    value: 'Trust',
    description: 'Trust account',
    sequence: 4,
    isDefault: false,
  },

  // ============================================================================
  // CORPORATE ACTION TYPE - Types of corporate actions
  // ============================================================================
  {
    code: 'CA_DIV',
    type: 'CorporateActionType',
    value: 'Dividend',
    description: 'Cash dividend payment',
    sequence: 1,
    isDefault: false,
  },
  {
    code: 'CA_SDV',
    type: 'CorporateActionType',
    value: 'Stock Dividend',
    description: 'Stock dividend distribution',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'CA_SPL',
    type: 'CorporateActionType',
    value: 'Stock Split',
    description: 'Stock split',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'CA_CON',
    type: 'CorporateActionType',
    value: 'Consolidation',
    description: 'Stock consolidation/reverse split',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'CA_RGT',
    type: 'CorporateActionType',
    value: 'Rights Issue',
    description: 'Rights issue offering',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'CA_BON',
    type: 'CorporateActionType',
    value: 'Bonus Issue',
    description: 'Bonus share distribution',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'CA_MRG',
    type: 'CorporateActionType',
    value: 'Merger',
    description: 'Company merger',
    sequence: 7,
    isDefault: false,
  },
  {
    code: 'CA_ACQ',
    type: 'CorporateActionType',
    value: 'Acquisition',
    description: 'Company acquisition',
    sequence: 8,
    isDefault: false,
  },

  // ============================================================================
  // ORDER STATUS - Trading order statuses
  // ============================================================================
  {
    code: 'OS_NEW',
    type: 'OrderStatus',
    value: 'New',
    description: 'New order submitted',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'OS_PEN',
    type: 'OrderStatus',
    value: 'Pending',
    description: 'Order pending execution',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'OS_PFL',
    type: 'OrderStatus',
    value: 'Partial Fill',
    description: 'Order partially filled',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'OS_FIL',
    type: 'OrderStatus',
    value: 'Filled',
    description: 'Order fully filled',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'OS_CAN',
    type: 'OrderStatus',
    value: 'Cancelled',
    description: 'Order cancelled',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'OS_REJ',
    type: 'OrderStatus',
    value: 'Rejected',
    description: 'Order rejected',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'OS_EXP',
    type: 'OrderStatus',
    value: 'Expired',
    description: 'Order expired',
    sequence: 7,
    isDefault: false,
  },

  // ============================================================================
  // TRADE SOURCE - Source of trade/price data
  // ============================================================================
  {
    code: 'TS_BBG',
    type: 'TradeSource',
    value: 'Bloomberg',
    description: 'Bloomberg data feed',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'TS_REU',
    type: 'TradeSource',
    value: 'Reuters',
    description: 'Reuters data feed',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'TS_INT',
    type: 'TradeSource',
    value: 'Internal',
    description: 'Internal pricing',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'TS_MAN',
    type: 'TradeSource',
    value: 'Manual',
    description: 'Manual entry',
    sequence: 4,
    isDefault: false,
  },

  // ============================================================================
  // INSTRUMENT TYPE - Detailed instrument types
  // ============================================================================
  {
    code: 'IT_COM',
    type: 'InstrumentType',
    value: 'Common Stock',
    description: 'Common shares/ordinary shares',
    sequence: 1,
    isDefault: true,
  },
  {
    code: 'IT_PRF',
    type: 'InstrumentType',
    value: 'Preferred Stock',
    description: 'Preferred shares',
    sequence: 2,
    isDefault: false,
  },
  {
    code: 'IT_ETF',
    type: 'InstrumentType',
    value: 'ETF',
    description: 'Exchange-traded fund',
    sequence: 3,
    isDefault: false,
  },
  {
    code: 'IT_MUT',
    type: 'InstrumentType',
    value: 'Mutual Fund',
    description: 'Mutual fund/unit trust',
    sequence: 4,
    isDefault: false,
  },
  {
    code: 'IT_GOV',
    type: 'InstrumentType',
    value: 'Government Bond',
    description: 'Government bonds/treasury',
    sequence: 5,
    isDefault: false,
  },
  {
    code: 'IT_CRP',
    type: 'InstrumentType',
    value: 'Corporate Bond',
    description: 'Corporate bonds',
    sequence: 6,
    isDefault: false,
  },
  {
    code: 'IT_REI',
    type: 'InstrumentType',
    value: 'REIT',
    description: 'Real Estate Investment Trust',
    sequence: 7,
    isDefault: false,
  },
  {
    code: 'IT_WAR',
    type: 'InstrumentType',
    value: 'Warrant',
    description: 'Warrants and options',
    sequence: 8,
    isDefault: false,
  },
];

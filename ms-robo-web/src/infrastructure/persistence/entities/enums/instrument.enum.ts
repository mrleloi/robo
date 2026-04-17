export enum AssetClass {
  EQUITY = 'equity',
  BOND = 'bond',
  FUND = 'fund',
  CASH = 'cash',
  FOREX = 'forex',
  DEPOSIT = 'deposit',
  STRUCTURED = 'structured',
  COMMODITY = 'commodity',
}

export enum InstrumentType {
  COMMON_STOCK = 'common_stock',
  PREFERRED_STOCK = 'preferred_stock',
  ETF = 'etf',
  MUTUAL_FUND = 'mutual_fund',
  GOVERNMENT_BOND = 'government_bond',
  CORPORATE_BOND = 'corporate_bond',
  REIT = 'reit',
  WARRANT = 'warrant',
}

export enum Market {
  SGX = 'sgx',
  NYSE = 'nyse',
  NASDAQ = 'nasdaq',
  HKEX = 'hkex',
  LSE = 'lse',
  TSE = 'tse',
  ASX = 'asx',
  TSX = 'tsx', // Toronto Stock Exchange
  ISE = 'ise', // Irish Stock Exchange / Euronext Dublin
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class HoldingItemDto {
  @ApiProperty({ description: 'Instrument ID' })
  instrumentId: string;

  @ApiProperty({ description: 'Instrument name' })
  instrumentName: string;

  @ApiProperty({ description: 'Instrument symbol' })
  instrumentSymbol: string;

  @ApiProperty({ description: 'Asset class' })
  assetClass: string;

  @ApiProperty({ description: 'Market' })
  market: string;

  @ApiProperty({ description: 'Quantity held' })
  quantity: number;

  @ApiProperty({ description: 'Average cost per unit' })
  averageCost: number;

  @ApiProperty({ description: 'Total cost basis' })
  costBasis: number;

  @ApiPropertyOptional({ description: 'Latest market price' })
  latestPrice: number | null;

  @ApiPropertyOptional({ description: 'Current market value' })
  marketValue: number | null;

  @ApiPropertyOptional({ description: 'Unrealized profit/loss' })
  unrealizedPL: number | null;

  @ApiPropertyOptional({ description: 'Unrealized P&L percentage' })
  unrealizedPLPercent: number | null;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiPropertyOptional({ description: 'Portfolio weight percentage' })
  weight: number | null;
}

export class AccountHoldingsResponseDto {
  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiProperty({ description: 'Holdings list', type: [HoldingItemDto] })
  holdings: HoldingItemDto[];

  @ApiProperty({ description: 'Total market value' })
  totalMarketValue: number;

  @ApiProperty({ description: 'Total cost basis' })
  totalCostBasis: number;

  @ApiProperty({ description: 'Total unrealized P&L' })
  totalUnrealizedPL: number;

  @ApiPropertyOptional({ description: 'Total unrealized P&L percentage' })
  totalUnrealizedPLPercent: number | null;

  @ApiProperty({ description: 'Base currency' })
  currency: string;
}

export class BalanceItemDto {
  @ApiProperty({ description: 'Currency code' })
  currency: string;

  @ApiProperty({ description: 'Balance amount' })
  amount: number;

  @ApiProperty({ description: 'Amount in base currency' })
  amountInBaseCurrency: number;

  @ApiProperty({ description: 'Exchange rate' })
  exchangeRate: number;
}

export class AccountBalancesResponseDto {
  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiProperty({ description: 'Balances by currency', type: [BalanceItemDto] })
  balances: BalanceItemDto[];

  @ApiProperty({ description: 'Total in base currency' })
  totalInBaseCurrency: number;

  @ApiProperty({ description: 'Base currency' })
  baseCurrency: string;
}

export class AccountSummaryResponseDto {
  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiProperty({ description: 'Account name' })
  accountName: string;

  @ApiProperty({ description: 'Total account value' })
  totalValue: number;

  @ApiProperty({ description: 'Cash balance' })
  cashBalance: number;

  @ApiProperty({ description: 'Holdings value' })
  holdingsValue: number;

  @ApiProperty({ description: 'Total cost basis' })
  totalCostBasis: number;

  @ApiProperty({ description: 'Total unrealized P&L' })
  totalUnrealizedPL: number;

  @ApiPropertyOptional({ description: 'Total unrealized P&L percentage' })
  totalUnrealizedPLPercent: number | null;

  @ApiProperty({ description: 'Number of holdings' })
  holdingsCount: number;

  @ApiProperty({ description: 'Number of open orders' })
  openOrdersCount: number;

  @ApiProperty({ description: 'Base currency' })
  currency: string;
}

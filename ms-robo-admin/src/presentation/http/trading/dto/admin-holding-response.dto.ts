import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginatedResponseDto } from '@shared/dto';
import {
  HoldingItemDto,
  AccountHoldingsResponseDto,
} from './account-trading.dto';

export class AdminHoldingItemDto {
  @ApiProperty({ description: 'Holding ID' })
  id: string;

  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiPropertyOptional({ description: 'Account name' })
  accountName: string | null;

  @ApiProperty({ description: 'Instrument ID' })
  instrumentId: string;

  @ApiPropertyOptional({ description: 'Instrument name' })
  instrumentName: string | null;

  @ApiPropertyOptional({ description: 'Instrument symbol' })
  instrumentSymbol: string | null;

  @ApiProperty({ description: 'Trade source' })
  tradeSource: string;

  @ApiProperty({ description: 'Quantity held' })
  quantity: number;

  @ApiProperty({ description: 'Last done price in front currency' })
  fLastDonePrice: number;

  @ApiProperty({ description: 'Last done price in base currency' })
  bLastDonePrice: number;

  @ApiPropertyOptional({ description: 'Value in front currency' })
  fValue: number | null;

  @ApiPropertyOptional({ description: 'Value in base currency' })
  bValue: number | null;

  @ApiProperty({ description: 'Front currency' })
  fCurrency: string;

  @ApiProperty({ description: 'Base currency' })
  bCurrency: string;

  @ApiProperty({ description: 'Front/Base currency rate' })
  fbCurrRate: number;

  @ApiProperty({ description: 'Last business date' })
  lastBizDate: Date;

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated timestamp' })
  updatedAt: Date;
}

export class AdminHoldingListResponseDto extends PaginatedResponseDto<AdminHoldingItemDto> {
  @ApiProperty({
    description: 'List of holdings',
    type: [AdminHoldingItemDto],
  })
  declare items: AdminHoldingItemDto[];
}

/**
 * Reuses HoldingItemDto as the valuation item type since the fields are identical.
 */
export { HoldingItemDto as AdminHoldingValuationItemDto };

export class AdminAccountHoldingsResponseDto extends AccountHoldingsResponseDto {
  @ApiProperty({
    description: 'Holdings with valuation',
    type: [HoldingItemDto],
  })
  declare holdings: HoldingItemDto[];
}

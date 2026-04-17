import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@persistence/entities';
import { PaginatedResponseDto } from '@shared/dto';

export class AdminOrderResponseDto {
  @ApiProperty({ description: 'Order ID' })
  id: string;

  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiPropertyOptional({ description: 'Account name' })
  accountName?: string;

  @ApiPropertyOptional({ description: 'Instrument ID' })
  instrumentId: string | null;

  @ApiPropertyOptional({ description: 'Instrument name' })
  instrumentName?: string;

  @ApiPropertyOptional({ description: 'Instrument symbol' })
  instrumentSymbol?: string;

  @ApiPropertyOptional({ description: 'Transaction code (e.g. BUY, SELL)' })
  transCode: string | null;

  @ApiProperty({ description: 'Transaction status', enum: OrderStatus })
  transStatus: string;

  @ApiProperty({ description: 'Order side (buy/sell)' })
  side: string;

  @ApiProperty({ description: 'Order type (market/limit)' })
  orderType: string;

  @ApiProperty({ description: 'Quantity' })
  quantity: number;

  @ApiProperty({ description: 'Price in front currency' })
  fPrice: number;

  @ApiProperty({ description: 'Amount in front currency' })
  fAmount: number;

  @ApiPropertyOptional({ description: 'Front currency' })
  fCurrency: string | null;

  @ApiPropertyOptional({ description: 'Base currency' })
  bCurrency: string | null;

  @ApiProperty({ description: 'Front/Base currency rate' })
  fbCurrRate: number;

  @ApiProperty({ description: 'Transaction reference code' })
  transRefCode: string;

  @ApiPropertyOptional({ description: 'External transaction code (FNZ)' })
  eTransCode: string | null;

  @ApiProperty({ description: 'Last business date' })
  lastBizDate: Date;

  @ApiPropertyOptional({ description: 'Settlement date' })
  settlementDate?: Date;

  @ApiPropertyOptional({ description: 'Description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Remarks' })
  remarks: string | null;

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: Date;

  @ApiPropertyOptional({ description: 'Updated timestamp' })
  updatedAt?: Date;
}

export class AdminOrderListResponseDto extends PaginatedResponseDto<AdminOrderResponseDto> {
  @ApiProperty({
    description: 'List of orders',
    type: [AdminOrderResponseDto],
  })
  declare items: AdminOrderResponseDto[];
}

export class RetryOrderResponseDto {
  @ApiProperty({ description: 'Order ID' })
  orderId: string;

  @ApiProperty({ description: 'Transaction reference code' })
  transRefCode: string;

  @ApiProperty({ description: 'Previous status', enum: OrderStatus })
  previousStatus: OrderStatus;

  @ApiProperty({ description: 'Current status', enum: OrderStatus })
  currentStatus: OrderStatus;

  @ApiPropertyOptional({ description: 'External transaction code (FNZ)' })
  eTransCode: string | null;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class ReconcileOrdersResponseDto {
  @ApiProperty({ description: 'Total orders processed' })
  totalProcessed: number;

  @ApiProperty({ description: 'Total orders updated' })
  totalUpdated: number;

  @ApiProperty({ description: 'Orders filled' })
  filledCount: number;

  @ApiProperty({ description: 'Orders rejected' })
  rejectedCount: number;

  @ApiProperty({ description: 'Orders unchanged' })
  unchangedCount: number;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

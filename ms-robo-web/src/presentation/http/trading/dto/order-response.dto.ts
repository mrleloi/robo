import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@persistence/entities';

export class OrderResponseDto {
  @ApiProperty({ description: 'Order ID' })
  id: string;

  @ApiProperty({ description: 'Transaction reference code' })
  transRefCode: string;

  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiPropertyOptional({ description: 'Account name' })
  accountName?: string;

  @ApiProperty({ description: 'Instrument ID' })
  instrumentId: string;

  @ApiProperty({ description: 'Instrument name' })
  instrumentName: string;

  @ApiProperty({ description: 'Instrument symbol' })
  instrumentSymbol: string;

  @ApiProperty({ description: 'Order side (buy/sell)' })
  side: string;

  @ApiProperty({ description: 'Order type (market/limit)' })
  orderType: string;

  @ApiProperty({ description: 'Order quantity' })
  quantity: number;

  @ApiProperty({ description: 'Order price' })
  price: number;

  @ApiProperty({ description: 'Order amount' })
  amount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Order status', enum: OrderStatus })
  status: OrderStatus;

  @ApiProperty({ description: 'Order date' })
  orderDate: Date;

  @ApiProperty({ description: 'Settlement date' })
  settlementDate: Date;

  @ApiPropertyOptional({ description: 'Order description' })
  description?: string;

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: Date;

  @ApiPropertyOptional({ description: 'Updated timestamp' })
  updatedAt?: Date;
}

export class PlaceOrderResponseDto {
  @ApiProperty({ description: 'Order ID' })
  orderId: string;

  @ApiProperty({ description: 'Transaction reference code' })
  transRefCode: string;

  @ApiProperty({ description: 'Order status', enum: OrderStatus })
  status: OrderStatus;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({ description: 'Settlement date' })
  settlementDate: Date;
}

export class CancelOrderResponseDto {
  @ApiProperty({ description: 'Order ID' })
  orderId: string;

  @ApiProperty({ description: 'Transaction reference code' })
  transRefCode: string;

  @ApiProperty({ description: 'Previous status', enum: OrderStatus })
  previousStatus: OrderStatus;

  @ApiProperty({ description: 'Current status', enum: OrderStatus })
  currentStatus: OrderStatus;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class OrderListResponseDto {
  @ApiProperty({ description: 'List of orders', type: [OrderResponseDto] })
  items: OrderResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages: number;
}

export class OpenOrdersResponseDto {
  @ApiProperty({ description: 'List of open orders', type: [OrderResponseDto] })
  orders: OrderResponseDto[];
}

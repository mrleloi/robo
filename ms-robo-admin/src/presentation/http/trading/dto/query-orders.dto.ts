import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { OrderStatus } from '@persistence/entities';
import { BaseAccountInstrumentQueryDto } from './base-account-instrument-query.dto';

export class QueryOrdersDto extends BaseAccountInstrumentQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by order status',
    enum: OrderStatus,
  })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({
    description: 'Filter by side (buy/sell)',
    enum: ['buy', 'sell'],
  })
  @IsOptional()
  @IsEnum(['buy', 'sell'])
  side?: 'buy' | 'sell';

  @ApiPropertyOptional({
    description: 'From date filter (ISO 8601)',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    description: 'To date filter (ISO 8601)',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({
    description: 'Sort by field',
    example: 'createdAt',
    default: 'createdAt',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';
}

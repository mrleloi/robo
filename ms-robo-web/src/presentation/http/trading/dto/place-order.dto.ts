import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsPositive,
  IsEnum,
  IsOptional,
  IsInt,
  Min,
} from 'class-validator';

export enum OrderSideDto {
  BUY = 'buy',
  SELL = 'sell',
}

export enum OrderTypeDto {
  MARKET = 'market',
  LIMIT = 'limit',
}

export class PlaceOrderDto {
  @ApiProperty({
    description: 'Account ID to place order from',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Instrument ID to trade',
    example: 'INS-00000001',
  })
  @IsString()
  @IsNotEmpty()
  instrumentId: string;

  @ApiProperty({
    description: 'Order side (buy or sell)',
    enum: OrderSideDto,
    example: OrderSideDto.BUY,
  })
  @IsEnum(OrderSideDto)
  side: OrderSideDto;

  @ApiProperty({
    description: 'Order type (market or limit)',
    enum: OrderTypeDto,
    example: OrderTypeDto.MARKET,
  })
  @IsEnum(OrderTypeDto)
  orderType: OrderTypeDto;

  @ApiProperty({
    description: 'Quantity to trade',
    example: 100,
  })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({
    description: 'Limit price (required for limit orders)',
    example: 50.25,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @IsPositive()
  limitPrice?: number;
}

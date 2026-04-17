import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  Min,
} from 'class-validator';

export class GenerateOrdersDto {
  @ApiProperty({
    description: 'Account ID to generate orders for',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Deposit amount to allocate',
    minimum: 0.01,
    example: 1000,
  })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({
    description: 'Currency of the deposit (ISO 4217)',
    example: 'SGD',
  })
  @IsString()
  @IsNotEmpty()
  currency: string;

  @ApiPropertyOptional({
    description: 'Funding request ID for idempotency tracking',
  })
  @IsString()
  @IsOptional()
  fundingRequestId?: string;
}

export class GenerateOrdersResponseDto {
  @ApiProperty({ description: 'Number of orders generated' })
  ordersGenerated: number;

  @ApiProperty({ description: 'Portfolio ID used for allocation' })
  portfolioId: string;

  @ApiProperty({ description: 'Summary message' })
  message: string;

  @ApiProperty({
    description: 'Details of each generated order',
    type: [Object],
  })
  orders: Array<{
    movementId: string;
    instrumentId: string;
    quantity: string;
    price: string;
    amount: string;
    externalRefCode?: string;
  }>;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsPositive,
  IsEnum,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';
import { RedemptionType } from '@persistence/entities/enums';

export class CreateInvestmentRedemptionDto {
  @ApiProperty({
    description: 'Account ID',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Holding ID to redeem from',
    example: 'HLD-00000001',
  })
  @IsString()
  @IsNotEmpty()
  holdingId: string;

  @ApiProperty({
    description: 'Instrument ID',
    example: 'INS-00000001',
  })
  @IsString()
  @IsNotEmpty()
  instrumentId: string;

  @ApiProperty({
    description: 'Instrument code',
    example: 'AAPL',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  instrumentCode: string;

  @ApiProperty({
    description: 'Instrument name',
    example: 'Apple Inc.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  instrumentName: string;

  @ApiProperty({
    description: 'Quantity to redeem',
    example: 100,
  })
  @IsNumber({ maxDecimalPlaces: 4 })
  @IsPositive()
  quantity: number;

  @ApiProperty({
    description: 'Redemption type (full or partial)',
    enum: RedemptionType,
    example: RedemptionType.PARTIAL,
  })
  @IsEnum(RedemptionType)
  redemptionType: RedemptionType;

  @ApiProperty({
    description: 'Settlement currency code',
    example: 'USD',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(3)
  settlementCurrency: string;

  @ApiPropertyOptional({
    description: 'Estimated value of redemption',
    example: 15000.5,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  estimatedValue?: number;
}

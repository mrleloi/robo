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
  ValidateIf,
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

  @ApiPropertyOptional({
    description:
      'Holding ID to redeem from (required for partial, optional for full)',
    example: 'HLD-00000001',
  })
  @ValidateIf((o) => o.redemptionType !== RedemptionType.FULL)
  @IsString()
  @IsNotEmpty()
  holdingId?: string;

  @ApiPropertyOptional({
    description: 'Instrument ID (required for partial, optional for full)',
    example: 'INS-00000001',
  })
  @ValidateIf((o) => o.redemptionType !== RedemptionType.FULL)
  @IsString()
  @IsNotEmpty()
  instrumentId?: string;

  @ApiPropertyOptional({
    description: 'Instrument code (required for partial, optional for full)',
    example: 'AAPL',
  })
  @ValidateIf((o) => o.redemptionType !== RedemptionType.FULL)
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  instrumentCode?: string;

  @ApiPropertyOptional({
    description: 'Instrument name (required for partial, optional for full)',
    example: 'Apple Inc.',
  })
  @ValidateIf((o) => o.redemptionType !== RedemptionType.FULL)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  instrumentName?: string;

  @ApiPropertyOptional({
    description: 'Quantity to redeem (required for partial, optional for full)',
    example: 100,
  })
  @ValidateIf((o) => o.redemptionType !== RedemptionType.FULL)
  @IsNumber({ maxDecimalPlaces: 4 })
  @IsPositive()
  quantity?: number;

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

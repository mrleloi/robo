import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsDateString,
  MaxLength,
} from 'class-validator';
import {
  AssetClass,
  Market,
  InstrumentType,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';

export class CreateInstrumentDto {
  @ApiProperty({
    example: 'AAPL',
    description: 'Short display name of the instrument',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  shortName: string;

  @ApiProperty({
    example: 'Apple Inc.',
    description: 'Full name of the instrument',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    example: 'AAPL',
    description: 'Stock ticker symbol',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ticker?: string;

  @ApiPropertyOptional({
    example: 'US0378331005',
    description: 'International Securities Identification Number',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  isin?: string;

  @ApiPropertyOptional({
    example: 'USD',
    description: 'Currency code (ISO 4217)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5)
  currency?: string;

  @ApiPropertyOptional({
    example: 100,
    description: 'Lot size / contract size',
  })
  @IsOptional()
  @IsNumber()
  size?: number;

  @ApiPropertyOptional({
    example: '2025-12-31',
    description: 'Expiry date for derivatives (ISO 8601)',
  })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiPropertyOptional({
    enum: AssetClass,
    example: AssetClass.EQUITY,
    description: 'Asset class classification',
  })
  @IsOptional()
  @IsEnum(AssetClass)
  assetClass?: AssetClass;

  @ApiPropertyOptional({
    enum: Market,
    example: Market.NASDAQ,
    description: 'Market/Exchange where the instrument is traded',
  })
  @IsOptional()
  @IsEnum(Market)
  market?: Market;

  @ApiPropertyOptional({
    example: 'TECH',
    description: 'Product class identifier',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  productClass?: string;

  @ApiPropertyOptional({
    enum: InstrumentType,
    example: InstrumentType.COMMON_STOCK,
    description: 'Type of financial instrument',
  })
  @IsOptional()
  @IsEnum(InstrumentType)
  productType?: InstrumentType;

  @ApiPropertyOptional({
    example: 'Technology',
    description: 'Industry sector',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  sector?: string;

  @ApiPropertyOptional({
    enum: RiskLevel,
    description: 'Risk level classification',
  })
  @IsOptional()
  @IsEnum(RiskLevel)
  riskLevel?: RiskLevel;

  @ApiPropertyOptional({
    enum: EntityStatus,
    default: EntityStatus.ACTIVE,
    description: 'Status of the instrument',
  })
  @IsOptional()
  @IsEnum(EntityStatus)
  status?: EntityStatus;
}

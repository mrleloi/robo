import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  InstrumentEntity,
  AssetClass,
  Market,
  InstrumentType,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';

export class InstrumentResponseDto {
  @ApiProperty({ example: 'INS-00000001' })
  id: string;

  @ApiProperty({ example: 'AAPL' })
  shortName: string;

  @ApiProperty({ example: 'Apple Inc.' })
  name: string;

  @ApiPropertyOptional({ example: 'AAPL', nullable: true })
  ticker: string | null;

  @ApiPropertyOptional({ example: 'US0378331005', nullable: true })
  isin: string | null;

  @ApiPropertyOptional({ example: 'USD', nullable: true })
  currency: string | null;

  @ApiPropertyOptional({ example: 100, nullable: true })
  size: number | null;

  @ApiPropertyOptional({ nullable: true })
  expiryDate: Date | null;

  @ApiPropertyOptional({ nullable: true })
  assetClass: AssetClass | null;

  @ApiPropertyOptional({ nullable: true })
  market: Market | null;

  @ApiPropertyOptional({ nullable: true })
  productClass: string | null;

  @ApiPropertyOptional({ nullable: true })
  productType: InstrumentType | null;

  @ApiPropertyOptional({ nullable: true })
  sector: string | null;

  @ApiPropertyOptional({ nullable: true })
  riskLevel: RiskLevel | null;

  @ApiPropertyOptional({ nullable: true })
  status: EntityStatus | null;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ nullable: true })
  updatedAt: Date | null;

  static fromEntity(entity: InstrumentEntity): InstrumentResponseDto {
    return {
      id: entity.id,
      shortName: entity.shortName ?? '',
      name: entity.name ?? '',
      ticker: entity.ticker ?? null,
      isin: entity.isin ?? null,
      currency: entity.currency ?? null,
      size: entity.size ?? null,
      expiryDate: entity.expiryDate ?? null,
      assetClass: entity.assetClass ?? null,
      market: entity.market ?? null,
      productClass: entity.productClass ?? null,
      productType: entity.productType ?? null,
      sector: entity.sector ?? null,
      riskLevel: entity.riskLevel ?? null,
      status: entity.status ?? null,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt ?? null,
    };
  }
}

export class PaginatedInstrumentResponseDto {
  @ApiProperty({ type: [InstrumentResponseDto] })
  data: InstrumentResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 10 })
  totalPages: number;
}

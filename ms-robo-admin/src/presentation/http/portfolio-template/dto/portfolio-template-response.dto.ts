import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  PortfolioTemplateResult,
  PortfolioTemplateWithDetails,
  TemplateDetailResult,
} from '@core/application/portfolio-template/ports';

export class TemplateDetailResponseDto {
  @ApiProperty({ example: 'PTD-00000001' })
  id: string;

  @ApiProperty({ example: 1 })
  lineId: number;

  @ApiPropertyOptional({ example: 'US Equities', nullable: true })
  name: string | null;

  @ApiPropertyOptional({ example: 'INS-00000001', nullable: true })
  instrumentId: string | null;

  @ApiPropertyOptional({ example: 'Equities', nullable: true })
  assetClass: string | null;

  @ApiPropertyOptional({ example: 'US', nullable: true })
  market: string | null;

  @ApiProperty({
    example: 53.5,
    description: 'Target allocation percentage (0-100)',
  })
  weightage: number | null;

  @ApiPropertyOptional({
    description: 'Linked instrument details',
    nullable: true,
  })
  instrument?: {
    id: string;
    shortName: string;
    name: string;
    ticker: string | null;
    isin: string | null;
  };

  static fromResult(result: TemplateDetailResult): TemplateDetailResponseDto {
    return {
      id: result.id,
      lineId: result.lineId,
      name: result.name,
      instrumentId: result.instrumentId,
      assetClass: result.assetClass,
      market: result.market,
      // Convert decimal (0-1) back to percentage (0-100)
      weightage: result.weightage
        ? result.weightage.times(100).toNumber()
        : null,
      instrument: result.instrument,
    };
  }
}

export class PortfolioTemplateResponseDto {
  @ApiProperty({ example: 'PTF-00000001' })
  id: string;

  @ApiPropertyOptional({
    example: 'Aggressive Growth Portfolio',
    nullable: true,
  })
  name: string | null;

  @ApiPropertyOptional({
    example: 'High-risk portfolio targeting maximum growth',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({ example: 'COM-00000001' })
  companyId: string;

  @ApiProperty({ example: 'high' })
  riskLevel: string;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ nullable: true })
  updatedAt: Date | null;

  @ApiPropertyOptional({
    type: [TemplateDetailResponseDto],
    description:
      'Asset allocation details (only included in single template response)',
  })
  details?: TemplateDetailResponseDto[];

  static fromResult(
    result: PortfolioTemplateResult,
  ): PortfolioTemplateResponseDto {
    return {
      id: result.id,
      name: result.name,
      description: result.description,
      companyId: result.companyId,
      riskLevel: result.riskLevel,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  static fromResultWithDetails(
    result: PortfolioTemplateWithDetails,
  ): PortfolioTemplateResponseDto {
    return {
      id: result.id,
      name: result.name,
      description: result.description,
      companyId: result.companyId,
      riskLevel: result.riskLevel,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      details: result.details.map(TemplateDetailResponseDto.fromResult),
    };
  }
}

export class PaginatedPortfolioTemplateResponseDto {
  @ApiProperty({ type: [PortfolioTemplateResponseDto] })
  data: PortfolioTemplateResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 10 })
  totalPages: number;
}

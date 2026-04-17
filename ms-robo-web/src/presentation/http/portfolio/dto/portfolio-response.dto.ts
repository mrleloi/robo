import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PortfolioAnswerDto {
  @ApiProperty({ example: 'QST-00000001' })
  questionId: string;

  @ApiPropertyOptional({ example: 'Investment Objectives' })
  questionName?: string;

  @ApiPropertyOptional({ example: 'What is your investment objective?' })
  questionDetail?: string;

  @ApiProperty({ example: 'capital_growth' })
  answer: string;
}

export class PortfolioSubmissionDto {
  @ApiProperty({ example: 'SUB-00000001' })
  id: string;

  @ApiProperty({ example: 'RISK_PROFILE' })
  questionGoal: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  answerDate: Date;

  @ApiPropertyOptional({ type: () => [PortfolioAnswerDto] })
  answers?: PortfolioAnswerDto[];
}

export class PortfolioDetailDto {
  @ApiProperty({ example: 'PTD-00000001' })
  id: string;

  @ApiProperty({ example: 1 })
  lineId: number;

  @ApiPropertyOptional({ example: 'US Equities' })
  name: string | null;

  @ApiPropertyOptional({ example: 'INS-00000001' })
  instrumentId: string | null;

  @ApiPropertyOptional({ example: 'VANGUARD AUST SHARES IDX ETF' })
  instrumentName: string | null;

  @ApiPropertyOptional({ example: 'Equities' })
  assetClass: string | null;

  @ApiPropertyOptional({ example: 'US' })
  market: string | null;

  @ApiPropertyOptional({
    example: 0.535,
    description: 'Target allocation (0.535 = 53.5%)',
  })
  weightage: number | null;
}

export class PortfolioResponseDto {
  @ApiProperty({ example: 'PTF-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'My Growth Portfolio' })
  name: string | null;

  @ApiPropertyOptional({
    example: 'A portfolio focused on long-term capital growth',
  })
  description: string | null;

  @ApiProperty({ example: 'MEDIUM', enum: ['HIGH', 'MEDIUM', 'LOW'] })
  riskLevel: string;

  @ApiPropertyOptional({
    example: 'USR-00000001',
    description: 'Owner user ID (null for model/template portfolios)',
  })
  userId?: string | null;

  @ApiProperty({
    example: 'draft',
    enum: ['draft', 'active', 'rebalancing', 'closed'],
  })
  status: string;

  @ApiProperty({ example: true })
  isPrimary: boolean;

  @ApiPropertyOptional({
    example: 'REQ-00000001',
    description: 'Latest request ID',
  })
  requestId?: string;

  @ApiPropertyOptional({
    example: 'PENDING_APPROVAL',
    description: 'Latest request status',
  })
  requestStatus?: string;

  @ApiPropertyOptional({ type: () => PortfolioSubmissionDto })
  submission?: PortfolioSubmissionDto;

  @ApiPropertyOptional({
    type: () => [PortfolioDetailDto],
    description: 'Portfolio asset allocations',
  })
  details?: PortfolioDetailDto[];

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: Date;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date | null;
}

export class PaginatedPortfolioResponseDto {
  @ApiProperty({ type: () => [PortfolioResponseDto] })
  data: PortfolioResponseDto[];

  @ApiProperty({ example: 10 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 1 })
  totalPages: number;
}

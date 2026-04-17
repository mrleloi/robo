import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemplateDetailResponseDto } from '../../portfolio-template/dto/portfolio-template-response.dto';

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

  @ApiPropertyOptional({ example: 'CMP-00000001' })
  companyId?: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  userName?: string;

  @ApiPropertyOptional({ example: 'USR-00000001' })
  userId?: string;

  @ApiPropertyOptional({
    example: 'active',
    description: 'Portfolio lifecycle status',
    enum: ['draft', 'active', 'rebalancing', 'closed'],
  })
  status?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Whether this is the user primary portfolio',
  })
  isPrimary?: boolean;

  @ApiPropertyOptional({
    type: [TemplateDetailResponseDto],
    description:
      'Asset allocation details (included in single portfolio response)',
  })
  details?: TemplateDetailResponseDto[];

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

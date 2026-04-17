import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PortfolioStatus } from '@persistence/entities/enums/portfolio.enum';

import { QueryMyPortfoliosDto } from './query-my-portfolios.dto';

export class QueryAllPortfoliosDto extends QueryMyPortfoliosDto {
  @ApiPropertyOptional({
    example: 'Growth',
    description: 'Search by portfolio name or assigned user name',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'high',
    description: 'Filter by risk level',
    enum: ['low', 'medium', 'high'],
  })
  @IsOptional()
  @IsString()
  riskLevel?: string;

  @ApiPropertyOptional({
    example: 'CMP-00000001',
    description: 'Filter by company ID',
  })
  @IsOptional()
  @IsString()
  companyId?: string;

  @ApiPropertyOptional({
    example: 'active',
    description: 'Filter by portfolio status',
    enum: PortfolioStatus,
  })
  @IsOptional()
  @IsEnum(PortfolioStatus)
  status?: PortfolioStatus;

  @ApiPropertyOptional({
    example: 'USR-00000001',
    description: 'Filter by user ID',
  })
  @IsOptional()
  @IsString()
  userId?: string;
}

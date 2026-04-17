import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { PortfolioStatus } from '@persistence/entities/enums/portfolio.enum';

export class UpdatePortfolioDto {
  @ApiPropertyOptional({
    example: 'My Growth Portfolio',
    description: 'Portfolio name',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    example: 'A portfolio focused on long-term capital growth',
    description: 'Portfolio description',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    example: 'medium',
    description: 'Portfolio risk level',
    enum: RiskLevel,
  })
  @IsOptional()
  @IsEnum(RiskLevel)
  riskLevel?: RiskLevel;

  @ApiPropertyOptional({
    example: 'active',
    description: 'Portfolio lifecycle status',
    enum: PortfolioStatus,
  })
  @IsOptional()
  @IsEnum(PortfolioStatus)
  status?: PortfolioStatus;

  @ApiPropertyOptional({
    example: false,
    description: 'Whether this is the user primary portfolio',
  })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

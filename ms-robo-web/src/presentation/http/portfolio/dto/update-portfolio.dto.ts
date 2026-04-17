import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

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
}

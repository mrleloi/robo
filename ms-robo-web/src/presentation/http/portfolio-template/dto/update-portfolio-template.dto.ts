import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RiskLevel } from '@persistence/entities/enums';
import { TemplateDetailDto } from './template-detail.dto';

export class UpdatePortfolioTemplateDto {
  @ApiPropertyOptional({
    example: 'Updated Portfolio Name',
    description: 'Updated name of the portfolio template',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    example: 'Updated description',
    description: 'Updated description of the portfolio template',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    enum: RiskLevel,
    example: RiskLevel.MEDIUM,
    description: 'Updated risk level classification',
  })
  @IsOptional()
  @IsEnum(RiskLevel)
  riskLevel?: RiskLevel;

  @ApiPropertyOptional({
    type: [TemplateDetailDto],
    description:
      'Updated asset allocation details. If provided, replaces all existing details. Total weightage must equal 100%.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TemplateDetailDto)
  details?: TemplateDetailDto[];
}

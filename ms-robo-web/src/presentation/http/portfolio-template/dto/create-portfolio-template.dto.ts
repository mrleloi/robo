import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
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

export class CreatePortfolioTemplateDto {
  @ApiProperty({
    example: 'Aggressive Growth Portfolio',
    description: 'Name of the portfolio template',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    example: 'High-risk portfolio targeting maximum growth',
    description: 'Description of the portfolio template',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'COM-00000001',
    description: 'Company ID this template belongs to',
  })
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @ApiProperty({
    enum: RiskLevel,
    example: RiskLevel.HIGH,
    description: 'Risk level classification',
  })
  @IsNotEmpty()
  @IsEnum(RiskLevel)
  riskLevel: RiskLevel;

  @ApiProperty({
    type: [TemplateDetailDto],
    description: 'Asset allocation details. Total weightage must equal 100%.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TemplateDetailDto)
  details: TemplateDetailDto[];
}

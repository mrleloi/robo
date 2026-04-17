import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  Min,
  Max,
} from 'class-validator';

export class TemplateDetailDto {
  @ApiProperty({
    example: 1,
    description: 'Line order within the template (must be unique)',
  })
  @IsNotEmpty()
  @IsNumber()
  lineId: number;

  @ApiPropertyOptional({
    example: 'US Equities',
    description: 'Description of this asset allocation',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'INS-00000001',
    description: 'Linked instrument ID',
  })
  @IsOptional()
  @IsString()
  instrumentId?: string;

  @ApiPropertyOptional({
    example: 'Equities',
    description:
      'Asset class (e.g., Equities, Fixed Income, Commodities, Cash)',
  })
  @IsOptional()
  @IsString()
  assetClass?: string;

  @ApiPropertyOptional({
    example: 'US',
    description: 'Market (e.g., US, Europe, Emerging Markets)',
  })
  @IsOptional()
  @IsString()
  market?: string;

  @ApiProperty({
    example: 53.5,
    description: 'Target allocation percentage (0-100). Total must equal 100%.',
    minimum: 0,
    maximum: 100,
  })
  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  @Max(100)
  weightage: number;
}

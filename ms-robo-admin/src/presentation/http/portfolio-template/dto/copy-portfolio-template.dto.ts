import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';

export class CopyPortfolioTemplateDto {
  @ApiProperty({
    example: 'Copy of Aggressive Portfolio',
    description: 'Name for the copied template',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    example: 'A copy of the original aggressive portfolio',
    description:
      'Description for the copied template (optional, defaults to source description)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

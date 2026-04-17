import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTrPortfolioRequestDto {
  @ApiProperty({
    description: 'The account ID to create the request for',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'The suggested portfolio ID',
    example: 'PTF-00000001',
  })
  @IsString()
  @IsNotEmpty()
  suggestedPortfolioId: string;

  @ApiPropertyOptional({
    description: 'Reason for the portfolio change',
    example: 'Risk profile reassessment',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}

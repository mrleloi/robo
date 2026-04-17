import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsEnum } from 'class-validator';
import { RiskLevel } from '@persistence/entities/enums';

/**
 * DTO for creating an admin-initiated portfolio change request
 */
export class CreateAdminPortfolioRequestDto {
  @ApiProperty({
    description: 'Target user ID whose portfolio will be changed',
    example: '123',
  })
  @IsString()
  @IsNotEmpty()
  targetUserId: string;

  @ApiProperty({
    description:
      'The current portfolio ID of the user (used to find submission)',
    example: 'PFL-00000001',
  })
  @IsString()
  @IsNotEmpty()
  portfolioId: string;

  @ApiPropertyOptional({
    description:
      'The suggested portfolio ID to assign (optional if suggestedRiskLevel is provided)',
    example: 'PFL-00000002',
  })
  @IsString()
  @IsOptional()
  suggestedPortfolioId?: string;

  @ApiPropertyOptional({
    description:
      'The suggested risk level (low/medium/high). Backend will find appropriate portfolio template.',
    enum: RiskLevel,
    example: 'medium',
  })
  @IsEnum(RiskLevel)
  @IsOptional()
  suggestedRiskLevel?: RiskLevel;

  @ApiProperty({
    description: 'Reason for the portfolio change request',
    example: 'User risk profile has changed significantly',
  })
  @IsString()
  @IsNotEmpty()
  reason: string;
}

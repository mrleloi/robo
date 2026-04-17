import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/**
 * DTO for cancelling a portfolio request
 */
export class CancelPortfolioRequestDto {
  @ApiPropertyOptional({
    description: 'Reason for cancellation',
    example: 'User changed their mind',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}

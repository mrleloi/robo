import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * DTO for rejecting a portfolio request
 */
export class RejectPortfolioRequestDto {
  @ApiProperty({
    description: 'Reason for rejection',
    example: 'Portfolio risk level does not match user profile',
    minLength: 10,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Rejection reason must be at least 10 characters' })
  reason: string;
}

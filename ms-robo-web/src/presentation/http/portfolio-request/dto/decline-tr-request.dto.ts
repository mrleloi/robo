import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/**
 * DTO for declining a TR-initiated portfolio request
 */
export class DeclineTrRequestDto {
  @ApiPropertyOptional({
    description: 'Reason for declining',
    example: 'I do not agree with this portfolio change',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}

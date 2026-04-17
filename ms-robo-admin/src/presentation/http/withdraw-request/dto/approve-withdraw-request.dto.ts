import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ApproveWithdrawRequestDto {
  @ApiPropertyOptional({
    description: 'Optional notes from the approver',
    example: 'Approved after verification',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

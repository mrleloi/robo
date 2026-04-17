import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RejectWithdrawRequestDto {
  @ApiProperty({
    description: 'Reason for rejection',
    example: 'Insufficient documentation provided',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  rejectionReason: string;
}

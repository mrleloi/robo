import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RejectFundingRequestDto {
  @ApiProperty({
    description: 'Reason for rejection',
    example: 'Proof of transfer document is invalid or unclear',
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  rejectionReason: string;
}

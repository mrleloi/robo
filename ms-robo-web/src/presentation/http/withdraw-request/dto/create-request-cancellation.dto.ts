import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateRequestCancellationDto {
  @ApiProperty({
    description: 'Account ID',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'ID of the original request to cancel',
    example: 'REQ-00000001',
  })
  @IsString()
  @IsNotEmpty()
  originalRequestId: string;

  @ApiProperty({
    description: 'Reason for cancellation',
    example: 'Changed my mind about the withdrawal',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  cancellationReason: string;
}

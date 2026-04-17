import { ApiProperty } from '@nestjs/swagger';
import { AccountRequestStatus } from '@persistence/entities/enums';

export class StatusChangeResponseDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({ description: 'Previous status', enum: AccountRequestStatus })
  previousStatus: AccountRequestStatus;

  @ApiProperty({ description: 'Current status', enum: AccountRequestStatus })
  currentStatus: AccountRequestStatus;

  @ApiProperty({ description: 'Result message' })
  message: string;
}

export class CreateRequestResponseDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({ description: 'Request status', enum: AccountRequestStatus })
  status: AccountRequestStatus;

  @ApiProperty({ description: 'Result message' })
  message: string;
}

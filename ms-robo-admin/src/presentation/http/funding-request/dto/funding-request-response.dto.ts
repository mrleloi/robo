import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  StatusChangeResponseDto,
  CreateRequestResponseDto,
  PaginatedDataResponseDto,
} from '@shared/dto';

export { CreateRequestResponseDto as CreateFundingRequestResponseDto };
export { StatusChangeResponseDto as FundingRequestStatusChangeResponseDto };

export class AttachmentInfoDto {
  @ApiPropertyOptional({ description: 'Attachment storage key' })
  attachmentKey?: string;

  @ApiProperty({ description: 'Attachment filename' })
  attachmentName: string;

  @ApiProperty({ description: 'Attachment MIME type' })
  attachmentType: string;

  @ApiProperty({ description: 'Attachment size in bytes' })
  attachmentSize: number;
}

export class FundingRequestResponseDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiPropertyOptional({ description: 'Account name' })
  accountName?: string;

  @ApiProperty({ description: 'Requester ID' })
  requesterId: string;

  @ApiPropertyOptional({ description: 'Requester name' })
  requesterName?: string;

  @ApiProperty({ description: 'Request date' })
  requestDate: Date;

  @ApiProperty({ description: 'Status', enum: AccountRequestStatus })
  status: AccountRequestStatus;

  @ApiProperty({ description: 'Status display name' })
  statusDisplayName: string;

  @ApiPropertyOptional({ description: 'Funding amount' })
  amount?: string;

  @ApiPropertyOptional({ description: 'Currency' })
  currency?: string;

  @ApiPropertyOptional({
    description: 'Attachment details',
    type: AttachmentInfoDto,
  })
  attachment?: AttachmentInfoDto;

  @ApiPropertyOptional({ description: 'Approver ID' })
  approverId?: string;

  @ApiPropertyOptional({ description: 'Approver name' })
  approverName?: string;

  @ApiPropertyOptional({ description: 'Approval date' })
  approvedAt?: Date;

  @ApiPropertyOptional({ description: 'Rejection reason' })
  rejectionReason?: string;

  @ApiPropertyOptional({ description: 'Processed date' })
  processedAt?: Date;

  @ApiPropertyOptional({ description: 'Expiry date' })
  expiresAt?: Date;

  @ApiProperty({ description: 'Created at' })
  createdAt: Date;

  @ApiPropertyOptional({ description: 'Updated at' })
  updatedAt?: Date;
}

export class FundingRequestListItemDto extends PickType(
  FundingRequestResponseDto,
  [
    'id',
    'accountId',
    'accountName',
    'requestDate',
    'status',
    'statusDisplayName',
    'amount',
    'currency',
    'createdAt',
  ] as const,
) {
  @ApiPropertyOptional({ description: 'Attachment filename' })
  attachmentName?: string;
}

export class FundingRequestListResponseDto extends PaginatedDataResponseDto<FundingRequestListItemDto> {
  @ApiProperty({ type: [FundingRequestListItemDto] })
  declare data: FundingRequestListItemDto[];
}

export class AttachmentUrlResponseDto {
  @ApiProperty({ description: 'Presigned URL to access the attachment' })
  url: string;

  @ApiProperty({ description: 'URL expiry time in seconds' })
  expiresIn: number;
}

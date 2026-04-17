import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

const ACCOUNT_REQUEST_TYPE_VALUES = [
  'fund_withdrawal',
  'request_cancellation',
  'investment_redemption',
  'portfolio_assignment',
  'portfolio_change',
] as const;

const ACCOUNT_REQUEST_STATUS_VALUES = [
  'draft',
  'pending_user_confirmation',
  'pending_approval',
  'approved',
  'rejected',
  'processing',
  'completed',
  'cancelled',
  'failed',
] as const;

export class WithdrawRequestResponseDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiProperty({ description: 'Requester user ID' })
  requesterId: number;

  @ApiPropertyOptional({ description: 'Requester name' })
  requesterName?: string;

  @ApiProperty({
    description: 'Request type',
    enum: ACCOUNT_REQUEST_TYPE_VALUES,
  })
  requestType: AccountRequestType;

  @ApiProperty({ description: 'Request date' })
  requestDate: Date;

  @ApiProperty({
    description: 'Current status',
    enum: ACCOUNT_REQUEST_STATUS_VALUES,
  })
  status: AccountRequestStatus;

  @ApiProperty({ description: 'Status display name' })
  statusDisplayName: string;

  @ApiPropertyOptional({ description: 'Amount' })
  amount?: string;

  @ApiPropertyOptional({ description: 'Currency' })
  currency?: string;

  @ApiPropertyOptional({ description: 'Request details' })
  details?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Approver user ID' })
  approverId?: number;

  @ApiPropertyOptional({ description: 'Approver name' })
  approverName?: string;

  @ApiPropertyOptional({ description: 'Approval timestamp' })
  approvedAt?: Date;

  @ApiPropertyOptional({ description: 'Rejection reason' })
  rejectionReason?: string;

  @ApiPropertyOptional({ description: 'Processing timestamp' })
  processedAt?: Date;

  @ApiPropertyOptional({ description: 'Expiry timestamp' })
  expiresAt?: Date;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiPropertyOptional({ description: 'Last update timestamp' })
  updatedAt?: Date;
}

export class WithdrawRequestListResponseDto {
  @ApiProperty({ type: () => [WithdrawRequestResponseDto] })
  data: WithdrawRequestResponseDto[];

  @ApiProperty({ description: 'Total number of records' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

export class CreateWithdrawRequestResponseDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({
    description: 'Request status',
    enum: ACCOUNT_REQUEST_STATUS_VALUES,
  })
  status: AccountRequestStatus;

  @ApiProperty({ description: 'Result message' })
  message: string;
}

export class WithdrawRequestStatusChangeResponseDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({
    description: 'Previous status',
    enum: ACCOUNT_REQUEST_STATUS_VALUES,
  })
  previousStatus: AccountRequestStatus;

  @ApiProperty({
    description: 'Current status',
    enum: ACCOUNT_REQUEST_STATUS_VALUES,
  })
  currentStatus: AccountRequestStatus;

  @ApiProperty({ description: 'Result message' })
  message: string;
}

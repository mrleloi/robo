export type FundingRequestStatus =
  | 'draft'
  | 'pending_user_confirmation'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface FundingRequestAttachment {
  attachmentKey?: string;
  attachmentName: string;
  attachmentType: string;
  attachmentSize: number;
}

export interface FundingRequest {
  id: string;
  accountId: string;
  accountName?: string;
  requesterId?: string;
  requesterName?: string;
  requestDate: string;
  status: FundingRequestStatus;
  statusDisplayName: string;
  amount?: string;
  currency?: string;
  attachment?: FundingRequestAttachment;
  attachmentName?: string;
  approverId?: string;
  approverName?: string;
  approvedAt?: string;
  rejectionReason?: string;
  processedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FundingRequestListResponse {
  data: FundingRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FundingRequestListParams {
  page?: number;
  limit?: number;
  accountId?: string;
  status?: FundingRequestStatus;
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface RejectFundingRequestData {
  rejectionReason: string;
}

export const FUNDING_REQUEST_STATUS = {
  DRAFT: 'draft',
  PENDING_USER_CONFIRMATION: 'pending_user_confirmation',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
} as const;

export type FundingRequestStatus =
  (typeof FUNDING_REQUEST_STATUS)[keyof typeof FUNDING_REQUEST_STATUS];

export interface FundingRequest {
  id: string;
  accountId: string;
  requesterId: string;
  amount: number;
  currency: string;
  status: FundingRequestStatus;
  proofOfTransferKey?: string;
  proofOfTransferFileName?: string;
  proofOfTransferUrl?: string;
  approvedBy?: string;
  approvedAt?: Date | string;
  rejectedBy?: string;
  rejectedAt?: Date | string;
  rejectionReason?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdBy: string;
  updatedBy?: string;
}

export interface PaginatedFundingRequestsResponse {
  data: FundingRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateFundingRequestRequest {
  accountId: string;
  amount: number;
  currency: string;
  proofOfTransfer: File;
}

export interface GetFundingRequestsParams {
  accountId?: string;
  status?: FundingRequestStatus;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface CreateFundingRequestResponse {
  id: string;
  status: FundingRequestStatus;
  message: string;
}

export interface FundingRequestStatusChangeResponse {
  id: string;
  status: FundingRequestStatus;
  message: string;
}

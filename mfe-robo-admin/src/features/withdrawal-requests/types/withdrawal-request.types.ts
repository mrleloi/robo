export type WithdrawRequestStatus =
  | 'draft'
  | 'pending_user_confirmation'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'failed';

export type WithdrawRequestType =
  | 'fund_withdrawal'
  | 'request_cancellation'
  | 'investment_redemption';

export interface WithdrawRequest {
  id: string;
  accountId: string;
  requesterId: number;
  requesterName?: string;
  requestType: WithdrawRequestType;
  requestDate: string;
  status: WithdrawRequestStatus;
  statusDisplayName: string;
  amount?: string;
  currency?: string;
  details?: Record<string, unknown>;
  approverId?: number;
  approverName?: string;
  approvedAt?: string;
  rejectionReason?: string;
  processedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WithdrawRequestListResponse {
  data: WithdrawRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface WithdrawRequestListParams {
  page?: number;
  limit?: number;
  accountId?: string;
  requestType?: WithdrawRequestType;
  status?: WithdrawRequestStatus;
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface ApproveWithdrawRequestData {
  approvalNotes?: string;
}

export interface RejectWithdrawRequestData {
  rejectionReason: string;
}

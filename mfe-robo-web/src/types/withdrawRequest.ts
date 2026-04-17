export const WITHDRAW_REQUEST_TYPES = {
  FUND_WITHDRAWAL: 'fund_withdrawal',
  REQUEST_CANCELLATION: 'request_cancellation',
  INVESTMENT_REDEMPTION: 'investment_redemption',
} as const;

export type WithdrawRequestType =
  (typeof WITHDRAW_REQUEST_TYPES)[keyof typeof WITHDRAW_REQUEST_TYPES];

export const WITHDRAW_REQUEST_STATUS = {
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

export type WithdrawRequestStatus =
  (typeof WITHDRAW_REQUEST_STATUS)[keyof typeof WITHDRAW_REQUEST_STATUS];

export const REDEMPTION_TYPES = {
  FULL: 'full',
  PARTIAL: 'partial',
} as const;

export type RedemptionType = (typeof REDEMPTION_TYPES)[keyof typeof REDEMPTION_TYPES];

export interface WithdrawRequest {
  id: string;
  accountId: string;
  requesterId: string;
  requestType: WithdrawRequestType;
  status: WithdrawRequestStatus;
  amount?: number;
  currency?: string;
  bankAccountNumber?: string;
  bankName?: string;
  bankCode?: string;
  beneficiaryName?: string;
  withdrawalMethod?: string;
  purpose?: string;
  originalRequestId?: string;
  cancellationReason?: string;
  holdingId?: string;
  instrumentId?: string;
  instrumentCode?: string;
  instrumentName?: string;
  quantity?: number;
  redemptionType?: RedemptionType;
  settlementCurrency?: string;
  estimatedValue?: number;
  approvedBy?: string;
  approvedAt?: Date | string;
  rejectedBy?: string;
  rejectedAt?: Date | string;
  rejectionReason?: string;
  processedBy?: string;
  processedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdBy: string;
  updatedBy?: string;
}

export interface PaginatedWithdrawRequestsResponse {
  data: WithdrawRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateFundWithdrawalRequest {
  accountId: string;
  amount: number;
  currency: string;
  bankAccountNumber?: string;
  bankName?: string;
  bankCode?: string;
  beneficiaryName?: string;
  withdrawalMethod?: string;
  purpose?: string;
}

export interface CreateRequestCancellationRequest {
  accountId: string;
  originalRequestId: string;
  cancellationReason?: string;
}

export interface CreateInvestmentRedemptionRequest {
  accountId: string;
  holdingId?: string;
  instrumentId?: string;
  instrumentCode?: string;
  instrumentName?: string;
  quantity?: number;
  redemptionType: RedemptionType;
  settlementCurrency: string;
  estimatedValue?: number;
}

export interface GetWithdrawRequestsParams {
  accountId?: string;
  requestType?: WithdrawRequestType;
  status?: WithdrawRequestStatus;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface ApproveWithdrawRequestRequest {
  approvalNotes?: string;
}

export interface RejectWithdrawRequestRequest {
  rejectionReason: string;
}

export interface CreateWithdrawRequestResponse {
  id: string;
  status: WithdrawRequestStatus;
  message: string;
}

export interface WithdrawRequestStatusChangeResponse {
  id: string;
  status: WithdrawRequestStatus;
  message: string;
}

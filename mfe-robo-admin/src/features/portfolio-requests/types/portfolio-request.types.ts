export type PortfolioRequestStatus =
  | 'pending_user_confirmation'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'failed';

export type PortfolioRequestType = 'ADMIN_INITIATED' | 'USER_INITIATED' | 'AUTOMATIC';

export interface PortfolioRequestRiskProfile {
  type: string;
  score: number;
  isOverridden: boolean;
}

export interface PortfolioRequestDetails {
  requestType: 'assignment' | 'change';
  initiatedBy: 'user' | 'admin';
  targetUserId?: string;
  submissionId?: string;
  currentPortfolioId?: string | null;
  currentRiskLevel?: string | null;
  suggestedPortfolioId: string;
  suggestedRiskLevel: string;
  riskProfile: PortfolioRequestRiskProfile;
  reason?: string;
  userConfirmedAt?: string;
}

export interface PortfolioRequest {
  id: string;
  accountId: string;
  accountName?: string;
  requesterId?: string;
  initiatorId: string;
  initiatorName?: string;
  requestType: string;
  status: PortfolioRequestStatus;
  statusDisplayName?: string;
  details: PortfolioRequestDetails;
  justification?: string;
  approverId?: string | null;
  approverName?: string;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  processedAt?: string | null;
  confirmedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PaginatedPortfolioRequestResponse {
  data: PortfolioRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PortfolioRequestListParams {
  page?: number;
  limit?: number;
  accountId?: string;
  requestType?: PortfolioRequestType;
  status?: PortfolioRequestStatus;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface ApprovePortfolioRequestData {
  approvalNotes?: string;
}

export interface RejectPortfolioRequestData {
  rejectionReason: string;
}

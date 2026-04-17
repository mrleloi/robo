import type { AccountRequestStatus, AccountRequestType } from './accountRequest';

export interface RiskProfileDetails {
  type: string;
  score: number;
  isOverridden: boolean;
}

export interface PortfolioRequestDetails {
  requestType: string;
  initiatedBy: string;
  targetUserId?: string;
  submissionId?: string;
  currentPortfolioId?: string | null;
  currentRiskLevel?: string | null;
  suggestedPortfolioId: string;
  suggestedRiskLevel: string;
  riskProfile: RiskProfileDetails;
  reason?: string;
  userConfirmedAt?: string;
}

export interface PortfolioRequest {
  id: string;
  accountId: string;
  requesterId?: string;
  requestType: AccountRequestType;
  requestDate: Date | string;
  status: AccountRequestStatus;
  details: PortfolioRequestDetails;
  approverId?: string | null;
  approvedAt?: Date | string | null;
  rejectionReason?: string | null;
  processedAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface PaginatedPortfolioRequestsResponse {
  data: PortfolioRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetPortfolioRequestsParams {
  accountId?: string;
  requestType?: AccountRequestType;
  status?: AccountRequestStatus;
  initiatedBy?: 'user' | 'admin' | 'tr';
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

import { apiManager } from '@/managers/apiManager';
import { withApiLog } from '@/utils/apiLogger';

import type {
  ApproveWithdrawRequestRequest,
  CreateFundWithdrawalRequest,
  CreateInvestmentRedemptionRequest,
  CreateRequestCancellationRequest,
  CreateWithdrawRequestResponse,
  GetWithdrawRequestsParams,
  PaginatedWithdrawRequestsResponse,
  RejectWithdrawRequestRequest,
  WithdrawRequest,
  WithdrawRequestStatusChangeResponse,
} from '@/types/withdrawRequest';

export const createFundWithdrawal = async (
  data: CreateFundWithdrawalRequest,
): Promise<CreateWithdrawRequestResponse> =>
  withApiLog('Create fund withdrawal', () =>
    apiManager.post<CreateWithdrawRequestResponse>('/v1/withdraw-requests/fund-withdrawal', data),
  );

export const createRequestCancellation = async (
  data: CreateRequestCancellationRequest,
): Promise<CreateWithdrawRequestResponse> =>
  withApiLog('Create request cancellation', () =>
    apiManager.post<CreateWithdrawRequestResponse>(
      '/v1/withdraw-requests/request-cancellation',
      data,
    ),
  );

export const createInvestmentRedemption = async (
  data: CreateInvestmentRedemptionRequest,
): Promise<CreateWithdrawRequestResponse> =>
  withApiLog('Create investment redemption', () =>
    apiManager.post<CreateWithdrawRequestResponse>(
      '/v1/withdraw-requests/investment-redemption',
      data,
    ),
  );

export const getWithdrawRequests = async (
  params: GetWithdrawRequestsParams = {},
): Promise<PaginatedWithdrawRequestsResponse> =>
  withApiLog('Get withdraw requests', () => {
    const {
      accountId,
      requestType,
      status,
      fromDate,
      toDate,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = params;

    return apiManager.get<PaginatedWithdrawRequestsResponse>('/v1/withdraw-requests', {
      params: { accountId, requestType, status, fromDate, toDate, page, limit, sortBy, sortOrder },
    });
  });

export const getPendingApprovals = async (
  params: GetWithdrawRequestsParams = {},
): Promise<PaginatedWithdrawRequestsResponse> =>
  withApiLog('Get pending approvals', () => {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'DESC' } = params;
    return apiManager.get<PaginatedWithdrawRequestsResponse>(
      '/v1/withdraw-requests/pending-approvals',
      { params: { page, limit, sortBy, sortOrder } },
    );
  });

export const getWithdrawRequestById = async (id: string): Promise<WithdrawRequest> =>
  withApiLog('Get withdraw request by ID', () =>
    apiManager.get<WithdrawRequest>(`/v1/withdraw-requests/${id}`),
  );

export const submitWithdrawRequest = async (
  id: string,
): Promise<WithdrawRequestStatusChangeResponse> =>
  withApiLog('Submit withdraw request', () =>
    apiManager.post<WithdrawRequestStatusChangeResponse>(`/v1/withdraw-requests/${id}/submit`),
  );

export const approveWithdrawRequest = async (
  id: string,
  data?: ApproveWithdrawRequestRequest,
): Promise<WithdrawRequestStatusChangeResponse> =>
  withApiLog('Approve withdraw request', () =>
    apiManager.post<WithdrawRequestStatusChangeResponse>(
      `/v1/withdraw-requests/${id}/approve`,
      data || {},
    ),
  );

export const rejectWithdrawRequest = async (
  id: string,
  data: RejectWithdrawRequestRequest,
): Promise<WithdrawRequestStatusChangeResponse> =>
  withApiLog('Reject withdraw request', () =>
    apiManager.post<WithdrawRequestStatusChangeResponse>(
      `/v1/withdraw-requests/${id}/reject`,
      data,
    ),
  );

export const cancelWithdrawRequest = async (
  id: string,
): Promise<WithdrawRequestStatusChangeResponse> =>
  withApiLog('Cancel withdraw request', () =>
    apiManager.post<WithdrawRequestStatusChangeResponse>(`/v1/withdraw-requests/${id}/cancel`),
  );

export const processWithdrawRequest = async (
  id: string,
): Promise<WithdrawRequestStatusChangeResponse> =>
  withApiLog('Process withdraw request', () =>
    apiManager.post<WithdrawRequestStatusChangeResponse>(`/v1/withdraw-requests/${id}/process`),
  );

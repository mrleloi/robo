import { apiManager } from '@/managers/apiManager';
import { withApiLog } from '@/utils/apiLogger';

import type {
  CreateFundingRequestRequest,
  CreateFundingRequestResponse,
  FundingRequest,
  FundingRequestStatusChangeResponse,
  GetFundingRequestsParams,
  PaginatedFundingRequestsResponse,
} from '@/types/fundingRequest';

export const createFundingRequest = async (
  data: CreateFundingRequestRequest,
): Promise<CreateFundingRequestResponse> =>
  withApiLog('Create funding request', () => {
    const formData = new FormData();
    formData.append('accountId', data.accountId);
    formData.append('amount', data.amount.toString());
    formData.append('currency', data.currency);
    formData.append('proofOfTransfer', data.proofOfTransfer);

    return apiManager.post<CreateFundingRequestResponse>('/v1/funding-requests', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });

export const getFundingRequests = async (
  params: GetFundingRequestsParams = {},
): Promise<PaginatedFundingRequestsResponse> =>
  withApiLog('Get funding requests', () => {
    const {
      accountId,
      status,
      fromDate,
      toDate,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = params;

    return apiManager.get<PaginatedFundingRequestsResponse>('/v1/funding-requests', {
      params: { accountId, status, fromDate, toDate, page, limit, sortBy, sortOrder },
    });
  });

export const getFundingRequestById = async (id: string): Promise<FundingRequest> =>
  withApiLog('Get funding request by ID', () =>
    apiManager.get<FundingRequest>(`/v1/funding-requests/${id}`),
  );

export const approveFundingRequest = async (
  id: string,
): Promise<FundingRequestStatusChangeResponse> =>
  withApiLog('Approve funding request', () =>
    apiManager.post<FundingRequestStatusChangeResponse>(`/v1/funding-requests/${id}/approve`),
  );

export const rejectFundingRequest = async (
  id: string,
  rejectionReason: string,
): Promise<FundingRequestStatusChangeResponse> =>
  withApiLog('Reject funding request', () =>
    apiManager.post<FundingRequestStatusChangeResponse>(`/v1/funding-requests/${id}/reject`, {
      rejectionReason,
    }),
  );

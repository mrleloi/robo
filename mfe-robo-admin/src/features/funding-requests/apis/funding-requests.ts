import { apiManager } from '../../../core/api/apiManager';
import type {
  FundingRequest,
  FundingRequestListParams,
  FundingRequestListResponse,
  RejectFundingRequestData,
} from '../types/funding-request.types';

const BASE_URL = '/v1/funding-requests';

export const fundingRequestsApi = {
  getAll: (params?: FundingRequestListParams) =>
    apiManager.get<FundingRequestListResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<FundingRequest>(`${BASE_URL}/${id}`),

  approve: (id: string) => apiManager.post<FundingRequest>(`${BASE_URL}/${id}/approve`),

  reject: (id: string, data: RejectFundingRequestData) =>
    apiManager.post<FundingRequest>(`${BASE_URL}/${id}/reject`, data),

  getAttachmentUrl: (id: string) =>
    apiManager.get<{ url: string; expiresIn: number }>(`${BASE_URL}/${id}/attachment`),
};

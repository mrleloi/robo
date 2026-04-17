import { apiManager } from '../../../core/api/apiManager';
import type {
  ApproveWithdrawRequestData,
  RejectWithdrawRequestData,
  WithdrawRequest,
  WithdrawRequestListParams,
  WithdrawRequestListResponse,
} from '../types/withdrawal-request.types';

const BASE_URL = '/v1/withdraw-requests';

export const withdrawalRequestsApi = {
  getAll: (params?: WithdrawRequestListParams) =>
    apiManager.get<WithdrawRequestListResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<WithdrawRequest>(`${BASE_URL}/${id}`),

  submit: (id: string) => apiManager.post<WithdrawRequest>(`${BASE_URL}/${id}/submit`),

  approve: (id: string, data?: ApproveWithdrawRequestData) =>
    apiManager.post<WithdrawRequest>(`${BASE_URL}/${id}/approve`, data),

  reject: (id: string, data: RejectWithdrawRequestData) =>
    apiManager.post<WithdrawRequest>(`${BASE_URL}/${id}/reject`, data),

  process: (id: string) => apiManager.post<WithdrawRequest>(`${BASE_URL}/${id}/process`),

  cancel: (id: string) => apiManager.post<WithdrawRequest>(`${BASE_URL}/${id}/cancel`),
};

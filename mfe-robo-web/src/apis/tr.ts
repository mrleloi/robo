import { apiManager } from '@/managers/apiManager';

export interface TrAccount {
  id: string;
  name: string;
  userId: string;
  clientName: string;
  username: string | null;
  status: string;
}

export interface TrAccountsResponse {
  data: TrAccount[];
}

export interface CreateRiskProfileRequestPayload {
  targetUserId: string;
  answers: { questionId: string; answer: string }[];
}

export interface CreateRiskProfileRequestResponse {
  requestId: string;
  submissionId: string;
  targetUserId: string;
  suggestedRiskLevel: string;
  riskProfileType: string;
  status: string;
}

export interface CreateStrategyChangeRequestPayload {
  targetUserId: string;
  currentPortfolioId: string;
  newRiskLevel: 'high' | 'medium' | 'low';
}

export interface CreateStrategyChangeRequestResponse {
  requestId: string;
  targetUserId: string;
  currentRiskLevel: string;
  suggestedRiskLevel: string;
  status: string;
}

export const trApi = {
  getAccounts: () => apiManager.get<TrAccountsResponse>('/v1/tr/accounts'),
  createRiskProfileRequest: (payload: CreateRiskProfileRequestPayload) =>
    apiManager.post<CreateRiskProfileRequestResponse>('/v1/tr/risk-profile-requests', payload),
  createStrategyChangeRequest: (payload: CreateStrategyChangeRequestPayload) =>
    apiManager.post<CreateStrategyChangeRequestResponse>(
      '/v1/tr/strategy-change-requests',
      payload,
    ),
};

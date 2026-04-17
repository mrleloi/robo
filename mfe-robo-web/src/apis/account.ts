import { apiManager } from '@/managers/apiManager';
import { withApiLog } from '@/utils/apiLogger';

import type { ClientAccountsResponse } from '@/types/account';

export interface UpdateBankInfoRequest {
  bankAccountNumber: string;
  bankName: string;
  bankCode: string;
  beneficiaryName: string;
}

export const getMyAccounts = async (): Promise<ClientAccountsResponse> =>
  withApiLog('Get my accounts', () =>
    apiManager.get<ClientAccountsResponse>('/v1/clients/me/accounts'),
  );

export const updateBankInfo = async (
  accountId: string,
  data: UpdateBankInfoRequest,
): Promise<void> =>
  withApiLog('Update bank info', () => apiManager.patch(`/v1/accounts/${accountId}`, data));

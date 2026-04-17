import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMyAccounts } from './account';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
  },
}));

describe('Account API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getMyAccounts', () => {
    it('should fetch client accounts', async () => {
      const mockResponse = {
        data: [
          {
            id: 'account-1',
            name: 'Main Account',
            status: 'ACTIVE',
            portfolio: {
              id: 'portfolio-1',
              name: 'Growth Portfolio',
              riskLevel: 'MODERATE',
            },
          },
        ],
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getMyAccounts();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/clients/me/accounts');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error on failure', async () => {
      vi.mocked(apiManager.get).mockRejectedValue(new Error('Network error'));

      await expect(getMyAccounts()).rejects.toThrow('Network error');
    });
  });
});

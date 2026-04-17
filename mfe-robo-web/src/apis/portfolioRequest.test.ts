import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cancelPortfolioRequest,
  confirmPortfolioRequest,
  declinePortfolioRequest,
  getMyPortfolioRequests,
  getPendingConfirmations,
  getPortfolioRequestById,
} from './portfolioRequest';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('PortfolioRequest API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getMyPortfolioRequests', () => {
    it('should fetch portfolio requests with default params', async () => {
      const mockResponse = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getMyPortfolioRequests();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests/my-requests', {
        params: {
          accountId: undefined,
          requestType: undefined,
          status: undefined,
          initiatedBy: undefined,
          fromDate: undefined,
          toDate: undefined,
          page: 1,
          limit: 20,
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should fetch portfolio requests with custom params', async () => {
      const mockResponse = { data: [], total: 0, page: 2, limit: 10, totalPages: 0 };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getMyPortfolioRequests({
        accountId: 'acc-1',
        page: 2,
        limit: 10,
        sortBy: 'status',
        sortOrder: 'ASC',
      });

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests/my-requests', {
        params: {
          accountId: 'acc-1',
          requestType: undefined,
          status: undefined,
          initiatedBy: undefined,
          fromDate: undefined,
          toDate: undefined,
          page: 2,
          limit: 10,
          sortBy: 'status',
          sortOrder: 'ASC',
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Fetch failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getMyPortfolioRequests()).rejects.toThrow('Fetch failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get my portfolio requests failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getPortfolioRequestById', () => {
    it('should fetch portfolio request by ID', async () => {
      const mockRequest = { id: 'pr-1', accountId: 'acc-1', status: 'PENDING' };
      vi.mocked(apiManager.get).mockResolvedValue(mockRequest);

      const result = await getPortfolioRequestById('pr-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests/pr-1');
      expect(result).toEqual(mockRequest);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Not found');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getPortfolioRequestById('invalid')).rejects.toThrow('Not found');
      expect(consoleSpy).toHaveBeenCalledWith('Get portfolio request by ID failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('confirmPortfolioRequest', () => {
    it('should confirm portfolio request', async () => {
      const mockResponse = { id: 'pr-1', status: 'CONFIRMED' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await confirmPortfolioRequest('pr-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr-1/confirm');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Confirm failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(confirmPortfolioRequest('pr-1')).rejects.toThrow('Confirm failed');
      expect(consoleSpy).toHaveBeenCalledWith('Confirm portfolio request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('cancelPortfolioRequest', () => {
    it('should cancel portfolio request without reason', async () => {
      const mockResponse = { id: 'pr-1', status: 'CANCELLED' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await cancelPortfolioRequest('pr-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr-1/cancel', {
        reason: undefined,
      });
      expect(result).toEqual(mockResponse);
    });

    it('should cancel portfolio request with reason', async () => {
      const mockResponse = { id: 'pr-1', status: 'CANCELLED' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await cancelPortfolioRequest('pr-1', 'Changed mind');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr-1/cancel', {
        reason: 'Changed mind',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Cancel failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(cancelPortfolioRequest('pr-1')).rejects.toThrow('Cancel failed');
      expect(consoleSpy).toHaveBeenCalledWith('Cancel portfolio request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getPendingConfirmations', () => {
    it('should fetch pending confirmations', async () => {
      const mockResponse = { data: [], total: 0, page: 1, limit: 20, totalPages: 0 };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getPendingConfirmations();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests/pending-confirmations');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Fetch pending failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getPendingConfirmations()).rejects.toThrow('Fetch pending failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get pending confirmations failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('declinePortfolioRequest', () => {
    it('should decline portfolio request without reason', async () => {
      const mockResponse = { id: 'pr-1', status: 'DECLINED' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await declinePortfolioRequest('pr-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr-1/decline', {
        reason: undefined,
      });
      expect(result).toEqual(mockResponse);
    });

    it('should decline portfolio request with reason', async () => {
      const mockResponse = { id: 'pr-1', status: 'DECLINED' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await declinePortfolioRequest('pr-1', 'Not suitable');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr-1/decline', {
        reason: 'Not suitable',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Decline failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(declinePortfolioRequest('pr-1')).rejects.toThrow('Decline failed');
      expect(consoleSpy).toHaveBeenCalledWith('Decline portfolio request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });
});

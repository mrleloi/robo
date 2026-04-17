import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  approveFundingRequest,
  createFundingRequest,
  getFundingRequestById,
  getFundingRequests,
  rejectFundingRequest,
} from './fundingRequest';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('FundingRequest API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createFundingRequest', () => {
    it('should create funding request with FormData', async () => {
      const mockResponse = { id: 'funding-1', status: 'PENDING_APPROVAL', message: 'Created' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const mockFile = new File(['test'], 'proof.pdf', { type: 'application/pdf' });
      const result = await createFundingRequest({
        accountId: 'account-1',
        amount: 1000,
        currency: 'SGD',
        proofOfTransfer: mockFile,
      });

      expect(apiManager.post).toHaveBeenCalledWith('/v1/funding-requests', expect.any(FormData), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Create failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const mockFile = new File(['test'], 'proof.pdf', { type: 'application/pdf' });
      await expect(
        createFundingRequest({
          accountId: 'account-1',
          amount: 1000,
          currency: 'SGD',
          proofOfTransfer: mockFile,
        }),
      ).rejects.toThrow('Create failed');
      expect(consoleSpy).toHaveBeenCalledWith('Create funding request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getFundingRequests', () => {
    it('should fetch funding requests with default params', async () => {
      const mockResponse = {
        data: [
          {
            id: 'funding-1',
            accountId: 'a1',
            requesterId: 'r1',
            amount: 1000,
            currency: 'SGD',
            status: 'PENDING_APPROVAL',
            createdAt: '',
            updatedAt: '',
            createdBy: '1',
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getFundingRequests();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/funding-requests', {
        params: {
          accountId: undefined,
          status: undefined,
          fromDate: undefined,
          toDate: undefined,
          page: 1,
          limit: 20,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should fetch funding requests with custom params', async () => {
      const mockResponse = { data: [], total: 0, page: 1, limit: 10, totalPages: 0 };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getFundingRequests({
        accountId: 'account-1',
        status: 'approved',
        page: 2,
        limit: 10,
      });

      expect(apiManager.get).toHaveBeenCalledWith('/v1/funding-requests', {
        params: {
          accountId: 'account-1',
          status: 'approved',
          fromDate: undefined,
          toDate: undefined,
          page: 2,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Fetch failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getFundingRequests()).rejects.toThrow('Fetch failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get funding requests failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getFundingRequestById', () => {
    it('should fetch funding request by ID', async () => {
      const mockRequest = {
        id: 'funding-1',
        accountId: 'a1',
        requesterId: 'r1',
        amount: 1000,
        currency: 'SGD',
        status: 'PENDING_APPROVAL',
        createdAt: '',
        updatedAt: '',
        createdBy: '1',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockRequest);

      const result = await getFundingRequestById('funding-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/funding-requests/funding-1');
      expect(result).toEqual(mockRequest);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Not found');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getFundingRequestById('invalid-id')).rejects.toThrow('Not found');
      expect(consoleSpy).toHaveBeenCalledWith('Get funding request by ID failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('approveFundingRequest', () => {
    it('should approve funding request', async () => {
      const mockResponse = { id: 'funding-1', status: 'APPROVED', message: 'Approved' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await approveFundingRequest('funding-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/funding-requests/funding-1/approve');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Approve failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(approveFundingRequest('funding-1')).rejects.toThrow('Approve failed');
      expect(consoleSpy).toHaveBeenCalledWith('Approve funding request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('rejectFundingRequest', () => {
    it('should reject funding request with reason', async () => {
      const mockResponse = { id: 'funding-1', status: 'REJECTED', message: 'Rejected' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await rejectFundingRequest('funding-1', 'Invalid proof');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/funding-requests/funding-1/reject', {
        rejectionReason: 'Invalid proof',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Reject failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(rejectFundingRequest('funding-1', 'Reason')).rejects.toThrow('Reject failed');
      expect(consoleSpy).toHaveBeenCalledWith('Reject funding request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });
});

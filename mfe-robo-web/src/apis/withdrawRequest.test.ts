import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  approveWithdrawRequest,
  cancelWithdrawRequest,
  createFundWithdrawal,
  createInvestmentRedemption,
  createRequestCancellation,
  getPendingApprovals,
  getWithdrawRequestById,
  getWithdrawRequests,
  processWithdrawRequest,
  rejectWithdrawRequest,
  submitWithdrawRequest,
} from './withdrawRequest';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('WithdrawRequest API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createFundWithdrawal', () => {
    it('should create fund withdrawal request', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'DRAFT', message: 'Created' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await createFundWithdrawal({
        accountId: 'account-1',
        amount: 500,
        currency: 'SGD',
      });

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/fund-withdrawal', {
        accountId: 'account-1',
        amount: 500,
        currency: 'SGD',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Create failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        createFundWithdrawal({ accountId: 'a1', amount: 500, currency: 'SGD' }),
      ).rejects.toThrow('Create failed');
      expect(consoleSpy).toHaveBeenCalledWith('Create fund withdrawal failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('createRequestCancellation', () => {
    it('should create request cancellation', async () => {
      const mockResponse = { id: 'cancel-1', status: 'DRAFT', message: 'Created' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await createRequestCancellation({
        accountId: 'account-1',
        originalRequestId: 'original-1',
        cancellationReason: 'Changed mind',
      });

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/request-cancellation', {
        accountId: 'account-1',
        originalRequestId: 'original-1',
        cancellationReason: 'Changed mind',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Cancel failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        createRequestCancellation({
          accountId: 'a1',
          originalRequestId: 'o1',
          cancellationReason: 'Reason',
        }),
      ).rejects.toThrow('Cancel failed');
      expect(consoleSpy).toHaveBeenCalledWith('Create request cancellation failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('createInvestmentRedemption', () => {
    it('should create investment redemption request', async () => {
      const mockResponse = { id: 'redemption-1', status: 'DRAFT', message: 'Created' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await createInvestmentRedemption({
        accountId: 'account-1',
        redemptionType: 'full',
        settlementCurrency: 'SGD',
      });

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/investment-redemption', {
        accountId: 'account-1',
        redemptionType: 'full',
        settlementCurrency: 'SGD',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Redemption failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        createInvestmentRedemption({
          accountId: 'a1',
          redemptionType: 'full',
          settlementCurrency: 'SGD',
        }),
      ).rejects.toThrow('Redemption failed');
      expect(consoleSpy).toHaveBeenCalledWith('Create investment redemption failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getWithdrawRequests', () => {
    it('should fetch withdraw requests with default params', async () => {
      const mockResponse = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getWithdrawRequests();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/withdraw-requests', {
        params: {
          accountId: undefined,
          requestType: undefined,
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

    it('should throw error when API fails', async () => {
      const mockError = new Error('Fetch failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getWithdrawRequests()).rejects.toThrow('Fetch failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get withdraw requests failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getPendingApprovals', () => {
    it('should fetch pending approvals', async () => {
      const mockResponse = { data: [], total: 0, page: 1, limit: 20, totalPages: 0 };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getPendingApprovals();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/withdraw-requests/pending-approvals', {
        params: { page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'DESC' },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Fetch pending failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getPendingApprovals()).rejects.toThrow('Fetch pending failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get pending approvals failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getWithdrawRequestById', () => {
    it('should fetch withdraw request by ID', async () => {
      const mockRequest = {
        id: 'withdraw-1',
        accountId: 'a1',
        requesterId: 'r1',
        requestType: 'FUND_WITHDRAWAL',
        status: 'PENDING_APPROVAL',
        createdAt: '',
        updatedAt: '',
        createdBy: '1',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockRequest);

      const result = await getWithdrawRequestById('withdraw-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1');
      expect(result).toEqual(mockRequest);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Not found');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getWithdrawRequestById('invalid')).rejects.toThrow('Not found');
      expect(consoleSpy).toHaveBeenCalledWith('Get withdraw request by ID failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('submitWithdrawRequest', () => {
    it('should submit withdraw request', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'PENDING_APPROVAL', message: 'Submitted' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await submitWithdrawRequest('withdraw-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1/submit');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Submit failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(submitWithdrawRequest('withdraw-1')).rejects.toThrow('Submit failed');
      expect(consoleSpy).toHaveBeenCalledWith('Submit withdraw request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('approveWithdrawRequest', () => {
    it('should approve withdraw request', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'APPROVED', message: 'Approved' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await approveWithdrawRequest('withdraw-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1/approve', {});
      expect(result).toEqual(mockResponse);
    });

    it('should approve withdraw request with notes', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'APPROVED', message: 'Approved' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await approveWithdrawRequest('withdraw-1', { approvalNotes: 'Verified' });

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1/approve', {
        approvalNotes: 'Verified',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Approve failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(approveWithdrawRequest('withdraw-1')).rejects.toThrow('Approve failed');
      expect(consoleSpy).toHaveBeenCalledWith('Approve withdraw request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('rejectWithdrawRequest', () => {
    it('should reject withdraw request', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'REJECTED', message: 'Rejected' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await rejectWithdrawRequest('withdraw-1', { rejectionReason: 'Invalid' });

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1/reject', {
        rejectionReason: 'Invalid',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Reject failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        rejectWithdrawRequest('withdraw-1', { rejectionReason: 'Reason' }),
      ).rejects.toThrow('Reject failed');
      expect(consoleSpy).toHaveBeenCalledWith('Reject withdraw request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('cancelWithdrawRequest', () => {
    it('should cancel withdraw request', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'CANCELLED', message: 'Cancelled' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await cancelWithdrawRequest('withdraw-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1/cancel');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Cancel failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(cancelWithdrawRequest('withdraw-1')).rejects.toThrow('Cancel failed');
      expect(consoleSpy).toHaveBeenCalledWith('Cancel withdraw request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('processWithdrawRequest', () => {
    it('should process withdraw request', async () => {
      const mockResponse = { id: 'withdraw-1', status: 'COMPLETED', message: 'Processed' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await processWithdrawRequest('withdraw-1');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/withdraw-1/process');
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Process failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(processWithdrawRequest('withdraw-1')).rejects.toThrow('Process failed');
      expect(consoleSpy).toHaveBeenCalledWith('Process withdraw request failed:', mockError);
      consoleSpy.mockRestore();
    });
  });
});

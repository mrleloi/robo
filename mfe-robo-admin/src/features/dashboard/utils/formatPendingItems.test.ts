import { describe, expect, it } from 'vitest';

import {
  formatFundingItems,
  formatPortfolioItems,
  formatWithdrawalItems,
  getPendingTotal,
} from './formatPendingItems';

describe('formatPendingItems', () => {
  describe('formatPortfolioItems', () => {
    it('returns empty array for undefined', () => {
      expect(formatPortfolioItems(undefined)).toEqual([]);
    });

    it('formats portfolio items', () => {
      const data = {
        data: [
          {
            id: '1',
            requestType: 'ADMIN_INITIATED',
            initiatorName: 'Admin',
            accountName: 'Acc1',
            status: 'pending',
            createdAt: '2024-01-15T00:00:00Z',
          },
        ],
      };
      const result = formatPortfolioItems(data);
      expect(result).toHaveLength(1);
      expect(result[0].title).toContain('Admin');
      expect(result[0].id).toBe('1');
    });
  });

  describe('formatWithdrawalItems', () => {
    it('returns empty array for undefined', () => {
      expect(formatWithdrawalItems(undefined)).toEqual([]);
    });

    it('formats withdrawal items', () => {
      const data = {
        data: [
          {
            id: '2',
            amount: 5000,
            currency: 'SGD',
            status: 'pending',
            requestDate: '2024-01-15T00:00:00Z',
          },
        ],
      };
      const result = formatWithdrawalItems(data);
      expect(result).toHaveLength(1);
      expect(result[0].title).toContain('Withdrawal');
    });
  });

  describe('formatFundingItems', () => {
    it('returns empty array for undefined', () => {
      expect(formatFundingItems(undefined)).toEqual([]);
    });
  });

  describe('getPendingTotal', () => {
    it('returns 0 for undefined', () => {
      expect(getPendingTotal(undefined)).toBe(0);
    });

    it('returns total from data', () => {
      expect(getPendingTotal({ total: 5 })).toBe(5);
    });
  });
});

import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  deletePortfolio,
  getMyPortfolios,
  getPortfolioById,
  updateMyStrategy,
  updatePortfolio,
} from './portfolio';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('Portfolio API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getMyPortfolios', () => {
    it('should fetch portfolios with default params', async () => {
      const mockResponse = {
        data: [
          { id: 'portfolio-1', name: 'Growth', riskLevel: 'medium', createdAt: '', updatedAt: '' },
        ],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getMyPortfolios();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolios/my-portfolios', {
        params: { page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'DESC' },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should fetch portfolios with custom params', async () => {
      const mockResponse = {
        data: [],
        total: 0,
        page: 2,
        limit: 10,
        totalPages: 0,
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getMyPortfolios({
        page: 2,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      });

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolios/my-portfolios', {
        params: { page: 2, limit: 10, sortBy: 'name', sortOrder: 'ASC' },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Network error');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getMyPortfolios()).rejects.toThrow('Network error');
      expect(consoleSpy).toHaveBeenCalledWith('Get my portfolios failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getPortfolioById', () => {
    it('should fetch portfolio by ID', async () => {
      const mockPortfolio = {
        id: 'portfolio-1',
        name: 'Growth',
        riskLevel: 'medium',
        createdAt: '',
        updatedAt: '',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockPortfolio);

      const result = await getPortfolioById('portfolio-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/portfolios/portfolio-1');
      expect(result).toEqual(mockPortfolio);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Not found');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getPortfolioById('invalid-id')).rejects.toThrow('Not found');
      expect(consoleSpy).toHaveBeenCalledWith('Get portfolio by ID failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('updatePortfolio', () => {
    it('should update portfolio', async () => {
      const mockPortfolio = {
        id: 'portfolio-1',
        name: 'Updated Name',
        riskLevel: 'medium',
        createdAt: '',
        updatedAt: '',
      };
      vi.mocked(apiManager.patch).mockResolvedValue(mockPortfolio);

      const result = await updatePortfolio('portfolio-1', { name: 'Updated Name' });

      expect(apiManager.patch).toHaveBeenCalledWith('/v1/portfolios/portfolio-1', {
        name: 'Updated Name',
      });
      expect(result).toEqual(mockPortfolio);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Update failed');
      vi.mocked(apiManager.patch).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(updatePortfolio('portfolio-1', { name: 'New' })).rejects.toThrow(
        'Update failed',
      );
      expect(consoleSpy).toHaveBeenCalledWith('Update portfolio failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('deletePortfolio', () => {
    it('should delete portfolio', async () => {
      vi.mocked(apiManager.delete).mockResolvedValue(undefined);

      await deletePortfolio('portfolio-1');

      expect(apiManager.delete).toHaveBeenCalledWith('/v1/portfolios/portfolio-1');
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Delete failed');
      vi.mocked(apiManager.delete).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(deletePortfolio('portfolio-1')).rejects.toThrow('Delete failed');
      expect(consoleSpy).toHaveBeenCalledWith('Delete portfolio failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('updateMyStrategy', () => {
    it('should update portfolio strategy with new risk level', async () => {
      const mockResponse = {
        id: 'portfolio-1',
        name: 'Growth Portfolio',
        description: 'A growth-focused portfolio',
        riskLevel: 'high' as const,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      vi.mocked(apiManager.patch).mockResolvedValue(mockResponse);

      const result = await updateMyStrategy('high');

      expect(apiManager.patch).toHaveBeenCalledWith('/v1/portfolios/my-strategy', {
        riskLevel: 'high',
      });
      expect(result).toBeDefined();
      expect(result.riskLevel).toBe('high');
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Strategy update failed');
      vi.mocked(apiManager.patch).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(updateMyStrategy('high')).rejects.toThrow('Strategy update failed');
      expect(consoleSpy).toHaveBeenCalledWith('Update portfolio strategy failed:', mockError);
      consoleSpy.mockRestore();
    });
  });
});

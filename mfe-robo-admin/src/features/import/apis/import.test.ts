import { describe, expect, it, vi } from 'vitest';

import { importApi } from './import';

const { mockPost, mockApiManager } = vi.hoisted(() => {
  const mockPost = vi.fn().mockResolvedValue({ data: {} });
  return {
    mockPost,
    mockApiManager: {
      get: vi.fn(),
      getInstance: vi.fn(() => ({ post: mockPost })),
    },
  };
});

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('importApi', () => {
  it('getBatches', () => {
    importApi.getBatches({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/import', { params: { page: 1 } });
  });

  it('getBatchById', () => {
    importApi.getBatchById('b1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/import/b1');
  });

  it('getBatchDetails', () => {
    importApi.getBatchDetails('b1', { page: 1, limit: 10 });
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/import/b1/details', {
      params: { page: 1, limit: 10 },
    });
  });

  it('createBatch', async () => {
    const file = new File(['csv'], 'test.csv');
    await importApi.createBatch('instruments' as never, file);
    expect(mockPost).toHaveBeenCalledWith('/v1/import', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });
});

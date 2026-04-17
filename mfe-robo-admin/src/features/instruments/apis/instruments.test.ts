import { describe, expect, it, vi } from 'vitest';

import { instrumentsApi } from './instruments';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    getInstance: vi.fn(() => ({ post: vi.fn() })),
  },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('instrumentsApi', () => {
  it('getAll calls GET /v1/instruments', () => {
    instrumentsApi.getAll({ page: 1, limit: 10 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/instruments', {
      params: { page: 1, limit: 10 },
    });
  });

  it('getById calls GET /v1/instruments/:id', () => {
    instrumentsApi.getById('123');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/instruments/123');
  });

  it('create calls POST /v1/instruments', () => {
    const data = { shortName: 'test' } as never;
    instrumentsApi.create(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/instruments', data);
  });

  it('update calls PATCH /v1/instruments/:id', () => {
    const data = { shortName: 'updated' } as never;
    instrumentsApi.update('123', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/instruments/123', data);
  });

  it('delete calls DELETE /v1/instruments/:id', () => {
    instrumentsApi.delete('123');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/instruments/123');
  });

  it('getPriceHistory calls GET /v1/instruments/:id/prices', () => {
    instrumentsApi.getPriceHistory('123');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/instruments/123/prices');
  });

  it('bulkImport posts FormData to /v1/instruments/import', async () => {
    const mockPost = vi.fn().mockResolvedValue({ data: { imported: 5 } });
    mockApiManager.getInstance.mockReturnValue({ post: mockPost });

    const file = new File(['csv'], 'test.csv', { type: 'text/csv' });
    await instrumentsApi.bulkImport(file, 'upsert');

    expect(mockPost).toHaveBeenCalledWith('/v1/instruments/import', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });
});

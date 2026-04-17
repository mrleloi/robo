import { describe, expect, it, vi } from 'vitest';

import { portfolioTemplatesApi } from './portfolio-templates';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('portfolioTemplatesApi', () => {
  it('getAll', () => {
    portfolioTemplatesApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolio-templates', {
      params: { page: 1 },
    });
  });

  it('getById', () => {
    portfolioTemplatesApi.getById('pt1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolio-templates/pt1');
  });

  it('create', () => {
    const data = { name: 'test' } as never;
    portfolioTemplatesApi.create(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/portfolio-templates', data);
  });

  it('update', () => {
    const data = { name: 'updated' } as never;
    portfolioTemplatesApi.update('pt1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/portfolio-templates/pt1', data);
  });

  it('delete', () => {
    portfolioTemplatesApi.delete('pt1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/portfolio-templates/pt1');
  });
});

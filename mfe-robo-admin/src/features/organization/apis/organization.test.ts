import { describe, expect, it, vi } from 'vitest';

import { organizationApi } from './organization';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('organizationApi', () => {
  it('getCompanies', () => {
    organizationApi.getCompanies({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/companies', { params: { page: 1 } });
  });

  it('createCompany', () => {
    const data = { name: 'Co' } as never;
    organizationApi.createCompany(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/companies', data);
  });

  it('getBranches', () => {
    organizationApi.getBranches({ companyId: 'c1' } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/branches', {
      params: { companyId: 'c1' },
    });
  });

  it('createBranch', () => {
    const data = { name: 'Branch', companyId: 'c1' } as never;
    organizationApi.createBranch(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/branches', data);
  });

  it('getAgents', () => {
    organizationApi.getAgents({ branchId: 'b1' } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/agents', { params: { branchId: 'b1' } });
  });

  it('createAgent', () => {
    const data = { name: 'Agent' } as never;
    organizationApi.createAgent(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/agents', data);
  });

  it('getTrCodes', () => {
    organizationApi.getTrCodes({ agentId: 'a1' } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/tr-codes', { params: { agentId: 'a1' } });
  });

  it('createTrCode', () => {
    const data = { code: 'TR1' } as never;
    organizationApi.createTrCode(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/tr-codes', data);
  });
});

import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  orgKeys,
  useAgents,
  useBranches,
  useCompanies,
  useCreateAgent,
  useCreateBranch,
  useCreateCompany,
  useCreateTrCode,
  useTrCodes,
} from './useOrganization';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getCompanies: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    createCompany: vi.fn().mockResolvedValue({}),
    getBranches: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    createBranch: vi.fn().mockResolvedValue({}),
    getAgents: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    createAgent: vi.fn().mockResolvedValue({}),
    getTrCodes: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    createTrCode: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/organization', () => ({
  organizationApi: mockApi,
}));

function wrapper({ children }: { children: ReactNode }) {
  const qc = createTestQueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('orgKeys', () => {
  it('generates query keys', () => {
    expect(orgKeys.companies.all).toEqual(['companies']);
    expect(orgKeys.branches.all).toEqual(['branches']);
    expect(orgKeys.agents.all).toEqual(['agents']);
    expect(orgKeys.trCodes.all).toEqual(['trCodes']);
  });
});

describe('useCompanies', () => {
  it('fetches companies', async () => {
    const { result } = renderHook(() => useCompanies(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useBranches', () => {
  it('fetches branches', async () => {
    const { result } = renderHook(() => useBranches(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAgents', () => {
  it('fetches agents', async () => {
    const { result } = renderHook(() => useAgents(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useTrCodes', () => {
  it('fetches TR codes', async () => {
    const { result } = renderHook(() => useTrCodes(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useCreateCompany', () => {
    const { result } = renderHook(() => useCreateCompany(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useCreateBranch', () => {
    const { result } = renderHook(() => useCreateBranch(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useCreateAgent', () => {
    const { result } = renderHook(() => useCreateAgent(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useCreateTrCode', () => {
    const { result } = renderHook(() => useCreateTrCode(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

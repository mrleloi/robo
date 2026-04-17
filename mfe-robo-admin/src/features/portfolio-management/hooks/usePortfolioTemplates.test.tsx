import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  portfolioTemplateKeys,
  useCreatePortfolioTemplate,
  useDeletePortfolioTemplate,
  usePortfolioTemplate,
  usePortfolioTemplates,
  useUpdatePortfolioTemplate,
} from './usePortfolioTemplates';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/portfolio-templates', () => ({ portfolioTemplatesApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('portfolioTemplateKeys', () => {
  it('generates keys', () => {
    expect(portfolioTemplateKeys.all).toEqual(['portfolio-templates']);
    expect(portfolioTemplateKeys.detail('1')).toEqual(['portfolio-templates', 'detail', '1']);
  });
});

describe('usePortfolioTemplates', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => usePortfolioTemplates(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('usePortfolioTemplate', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => usePortfolioTemplate('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useCreatePortfolioTemplate', () => {
    const { result } = renderHook(() => useCreatePortfolioTemplate(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useUpdatePortfolioTemplate', () => {
    const { result } = renderHook(() => useUpdatePortfolioTemplate(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useDeletePortfolioTemplate', () => {
    const { result } = renderHook(() => useDeletePortfolioTemplate(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { server } from '../../../test/mocks/server';
import {
  useActivatePortfolios,
  useCreatePortfolioChangeRequest,
  useDeleteUserPortfolio,
  useExportUserPortfolios,
  userPortfolioKeys,
  useUpdateUserPortfolio,
  useUserPortfolio,
  useUserPortfolios,
} from './useUserPortfolios';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    activateBulk: vi.fn().mockResolvedValue([]),
    createChangeRequest: vi.fn().mockResolvedValue({}),
    exportAll: vi.fn(),
  },
}));

vi.mock('../apis/user-portfolios', () => ({ userPortfoliosApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('userPortfolioKeys', () => {
  it('generates keys', () => {
    expect(userPortfolioKeys.all).toEqual(['user-portfolios']);
    expect(userPortfolioKeys.detail('1')).toEqual(['user-portfolios', 'detail', '1']);
  });
});

describe('useUserPortfolios', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useUserPortfolios(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useUserPortfolio', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => useUserPortfolio('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useUpdateUserPortfolio', () => {
    const { result } = renderHook(() => useUpdateUserPortfolio(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useDeleteUserPortfolio', () => {
    const { result } = renderHook(() => useDeleteUserPortfolio(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useActivatePortfolios', () => {
    const { result } = renderHook(() => useActivatePortfolios(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useCreatePortfolioChangeRequest', () => {
    const { result } = renderHook(() => useCreatePortfolioChangeRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useExportUserPortfolios', () => {
  it('success: triggers blob download and toasts success', async () => {
    const createObjectURL = vi.fn(() => 'blob:fake-url');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    mockApi.exportAll.mockResolvedValue({
      data: new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      status: 200,
      headers: { 'content-disposition': 'attachment; filename="user-portfolios-test.xlsx"' },
    });

    const { toast } = await import('sonner');

    const { result } = renderHook(() => useExportUserPortfolios(), { wrapper });
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blobArg = (createObjectURL.mock.calls as unknown as [Blob[]])[0][0];
    expect(blobArg.type).toContain('spreadsheetml');

    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake-url');
    expect(toast.success).toHaveBeenCalledWith('Portfolios exported successfully');

    clickSpy.mockRestore();
  });

  it('error: toasts error and does not call createObjectURL', async () => {
    server.use(
      http.get('http://localhost:3002/api/v1/portfolios/export', () =>
        HttpResponse.json({ message: 'Forbidden' }, { status: 403 }),
      ),
    );

    const createObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });

    const error = Object.assign(new Error('Request failed with status 403'), {
      response: { status: 403 },
    });
    mockApi.exportAll.mockRejectedValue(error);

    const { toast } = await import('sonner');

    const { result } = renderHook(() => useExportUserPortfolios(), { wrapper });
    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(createObjectURL).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });
});

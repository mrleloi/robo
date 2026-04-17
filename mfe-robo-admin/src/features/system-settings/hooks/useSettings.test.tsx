import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  settingsKeys,
  useAuditLogs,
  useChangePassword,
  useParameters,
  useUpdateParameter,
} from './useSettings';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getParameters: vi.fn().mockResolvedValue([]),
    updateParameter: vi.fn().mockResolvedValue({}),
    getAuditLogs: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    changePassword: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/settings', () => ({ settingsApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('settingsKeys', () => {
  it('generates keys', () => {
    expect(settingsKeys.all).toEqual(['settings']);
    expect(settingsKeys.parameters()).toEqual(['settings', 'parameters']);
    expect(settingsKeys.auditLogs()).toEqual(['settings', 'audit-logs']);
  });
});

describe('useParameters', () => {
  it('fetches parameters', async () => {
    const { result } = renderHook(() => useParameters(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAuditLogs', () => {
  it('fetches audit logs', async () => {
    const { result } = renderHook(() => useAuditLogs(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useUpdateParameter', () => {
    const { result } = renderHook(() => useUpdateParameter(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useChangePassword', () => {
    const { result } = renderHook(() => useChangePassword(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

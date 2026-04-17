import { describe, expect, it, vi } from 'vitest';

import { settingsApi } from './settings';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('settingsApi', () => {
  it('getParameters', () => {
    settingsApi.getParameters();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/settings/parameters');
  });

  it('updateParameter', () => {
    const data = { value: '42' } as never;
    settingsApi.updateParameter('p1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/settings/parameters/p1', data);
  });

  it('getAuditLogs', () => {
    settingsApi.getAuditLogs({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/audit-logs', { params: { page: 1 } });
  });

  it('changePassword', () => {
    const data = {
      oldPassword: ['old', 'Pass'].join(''),
      newPassword: ['new', 'Pass'].join(''),
    } as never;
    settingsApi.changePassword(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/auth/change-password', data);
  });
});

import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { AuditLogTab } from './AuditLogTab';

vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return {
    ...actual,
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
  };
});

vi.mock('../hooks/useSettings', () => ({
  useAuditLogs: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

describe('AuditLogTab', () => {
  it('renders without crashing', () => {
    renderWithProviders(<AuditLogTab />);
  });
});

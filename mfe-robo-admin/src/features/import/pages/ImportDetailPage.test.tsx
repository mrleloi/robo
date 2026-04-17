import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ImportDetailPage from './ImportDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ batchId: '1' }),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../hooks/useImport', () => ({
  useImportBatch: () => ({
    data: {
      id: '1',
      type: 'INSTRUMENTS',
      status: 'COMPLETED',
      createdAt: '2024-01-01',
      totalRows: 10,
      successRows: 8,
      failedRows: 2,
    },
    isLoading: false,
  }),
  useImportBatchDetails: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

describe('ImportDetailPage', () => {
  it('renders without crashing', () => {
    const { container } = render(<ImportDetailPage />);
    expect(container).toBeTruthy();
  });
});

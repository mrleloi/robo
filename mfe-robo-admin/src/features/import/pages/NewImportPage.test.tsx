import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import NewImportPage from './NewImportPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

vi.mock('../hooks/useImport', () => ({
  useCreateImportBatch: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('NewImportPage', () => {
  it('renders without crashing', () => {
    const { container } = render(<NewImportPage />);
    expect(container).toBeTruthy();
  });
});

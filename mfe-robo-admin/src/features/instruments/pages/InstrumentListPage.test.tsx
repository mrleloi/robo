import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import InstrumentListPage from './InstrumentListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useInstruments', () => ({
  useInstruments: () => ({ data: { data: [], total: 0 }, isLoading: false }),
  useCreateInstrument: () => ({ mutate: vi.fn(), isPending: false }),
  useImportInstruments: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/InstrumentFormModal', () => ({
  InstrumentFormModal: () => null,
}));

vi.mock('../components/ImportInstrumentsModal', () => ({
  ImportInstrumentsModal: () => null,
}));

describe('InstrumentListPage', () => {
  it('renders page title', () => {
    render(<InstrumentListPage />);
    expect(screen.getByText('Instruments')).toBeInTheDocument();
  });

  it('renders filter bar', () => {
    render(<InstrumentListPage />);
    expect(screen.getByPlaceholderText('Search instruments...')).toBeInTheDocument();
  });

  it('renders empty state when no data', () => {
    render(<InstrumentListPage />);
    expect(screen.getByText('No instruments found')).toBeInTheDocument();
  });

  it('renders add instrument button', () => {
    render(<InstrumentListPage />);
    expect(screen.getByText('Add Instrument')).toBeInTheDocument();
  });
});

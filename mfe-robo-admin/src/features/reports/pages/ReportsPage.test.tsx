import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ReportsPage from './ReportsPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

describe('ReportsPage', () => {
  it('renders page title', () => {
    render(<ReportsPage />);
    expect(screen.getByText('Reports')).toBeInTheDocument();
  });
});

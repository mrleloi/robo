import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { UnauthorizedPage } from './UnauthorizedPage';

vi.mock('react-router', () => ({
  useNavigate: () => vi.fn(),
}));

describe('UnauthorizedPage', () => {
  it('renders access denied message', () => {
    render(<UnauthorizedPage />);
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText("You don't have permission to access this page.")).toBeInTheDocument();
  });

  it('renders back to dashboard button', () => {
    render(<UnauthorizedPage />);
    expect(screen.getByText('Back to Dashboard')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NotFoundPage } from './NotFoundPage';

vi.mock('react-router', () => ({
  useNavigate: () => vi.fn(),
}));

describe('NotFoundPage', () => {
  it('renders not found message', () => {
    render(<NotFoundPage />);
    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    expect(screen.getByText("The page you're looking for doesn't exist.")).toBeInTheDocument();
  });

  it('renders back to dashboard button', () => {
    render(<NotFoundPage />);
    expect(screen.getByText('Back to Dashboard')).toBeInTheDocument();
  });
});

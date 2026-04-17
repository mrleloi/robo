import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PendingRequestTabs } from './PendingRequestTabs';

vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

describe('PendingRequestTabs', () => {
  const defaultProps = {
    title: 'Pending',
    portfolioItems: [],
    withdrawalItems: [],
    fundingItems: [],
    portfolioTotal: 3,
    withdrawalTotal: 2,
    fundingTotal: 1,
    portfolioLoading: false,
    withdrawalsLoading: false,
    fundingLoading: false,
  };

  it('renders title and tab counts', () => {
    render(<PendingRequestTabs {...defaultProps} />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Portfolio (3)')).toBeInTheDocument();
    expect(screen.getByText('Withdrawal (2)')).toBeInTheDocument();
    expect(screen.getByText('Funding (1)')).toBeInTheDocument();
  });
});

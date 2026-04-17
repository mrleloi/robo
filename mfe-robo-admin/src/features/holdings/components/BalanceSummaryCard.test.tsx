import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { AccountBalance } from '../types/holdings.types';
import { BalanceSummaryCard } from './BalanceSummaryCard';

describe('BalanceSummaryCard', () => {
  it('renders loading state', () => {
    render(<BalanceSummaryCard balance={undefined} isLoading={true} />);
  });

  it('renders not available message when no balance', () => {
    render(<BalanceSummaryCard balance={undefined} isLoading={false} />);
    expect(screen.getByText(/not available/i)).toBeInTheDocument();
  });

  it('renders balance data', () => {
    const balance = {
      cashBalance: 10000,
      portfolioValue: 50000,
      totalValue: 60000,
      currency: 'USD',
    };
    render(<BalanceSummaryCard balance={balance as unknown as AccountBalance} isLoading={false} />);
    expect(screen.getByText('Cash Balance')).toBeInTheDocument();
    expect(screen.getByText('Portfolio Value')).toBeInTheDocument();
    expect(screen.getByText('Total Value')).toBeInTheDocument();
  });
});

import { render } from '@testing-library/react';
import { describe, it } from 'vitest';

import type { AccountHolding } from '../types/holdings.types';
import { HoldingBreakdownTable } from './HoldingBreakdownTable';

describe('HoldingBreakdownTable', () => {
  it('renders loading state', () => {
    render(<HoldingBreakdownTable holdings={[]} isLoading={true} />);
  });

  it('renders empty state', () => {
    render(<HoldingBreakdownTable holdings={[]} isLoading={false} />);
  });

  it('renders with data', () => {
    const holdings = [
      {
        id: '1',
        instrumentName: 'STI ETF',
        ticker: 'ES3',
        quantity: 100,
        averageCost: 3.5,
        marketPrice: 3.8,
        marketValue: 380,
        unrealizedPnL: 30,
        currency: 'SGD',
      },
    ];
    render(
      <HoldingBreakdownTable
        holdings={holdings as unknown as AccountHolding[]}
        isLoading={false}
      />,
    );
  });
});

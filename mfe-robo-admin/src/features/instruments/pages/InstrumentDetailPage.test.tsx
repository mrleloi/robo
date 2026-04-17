import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import InstrumentDetailPage from './InstrumentDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ id: '1' }),
}));

vi.mock('../hooks/useInstruments', () => ({
  useInstrument: () => ({
    data: {
      id: '1',
      name: 'SPDR S&P 500',
      ticker: 'SPY',
      status: 'active',
      assetClass: 'EQUITY',
      currency: 'USD',
    },
    isLoading: false,
  }),
  usePriceHistory: () => ({ data: { data: [] }, isLoading: false }),
}));

vi.mock('../components/PriceHistoryTable', () => ({
  PriceHistoryTable: () => <div data-testid="price-table">Price History</div>,
}));

describe('InstrumentDetailPage', () => {
  it('renders instrument name', () => {
    render(<InstrumentDetailPage />);
    expect(screen.getAllByText('SPDR S&P 500').length).toBeGreaterThan(0);
  });

  it('renders instrument ticker', () => {
    render(<InstrumentDetailPage />);
    expect(screen.getByText('SPY')).toBeInTheDocument();
  });
});

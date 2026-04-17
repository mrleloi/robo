import { render } from '@testing-library/react';
import { describe, it } from 'vitest';

import type { InstrumentPrice } from '../types/instrument.types';
import { PriceHistoryTable } from './PriceHistoryTable';

describe('PriceHistoryTable', () => {
  it('renders empty state', () => {
    render(<PriceHistoryTable prices={[]} />);
  });

  it('renders with data', () => {
    const prices = [{ id: '1', date: '2024-01-15', price: 3.45 }];
    render(<PriceHistoryTable prices={prices as unknown as InstrumentPrice[]} />);
  });
});

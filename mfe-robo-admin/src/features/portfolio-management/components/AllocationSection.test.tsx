import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AllocationSection } from './AllocationSection';

vi.mock('./AllocationChart', () => ({
  AllocationChart: () => <div data-testid="chart">Chart</div>,
}));

describe('AllocationSection', () => {
  it('renders without crashing', () => {
    const details = [
      {
        id: '1',
        lineId: 1,
        instrument: { id: 'i1', shortName: 'STI', name: 'STI ETF', ticker: null, isin: null },
        weightage: 50,
      },
      {
        id: '2',
        lineId: 2,
        instrument: { id: 'i2', shortName: 'ABF', name: 'ABF Bond', ticker: null, isin: null },
        weightage: 50,
      },
    ];
    render(<AllocationSection details={details} />);
    expect(screen.getByText('Instrument Allocation')).toBeInTheDocument();
    expect(screen.getByText('Asset Class Breakdown')).toBeInTheDocument();
    expect(screen.getByText('Instrument Allocations')).toBeInTheDocument();
  });
});

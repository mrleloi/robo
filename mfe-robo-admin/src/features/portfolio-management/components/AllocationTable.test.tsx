import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PortfolioTemplateDetail } from '../types/portfolio-template.types';
import { AllocationTable } from './AllocationTable';

describe('AllocationTable', () => {
  it('renders empty state', () => {
    render(<AllocationTable details={[]} />);
    expect(screen.getByText('No allocations')).toBeInTheDocument();
  });

  it('renders with data', () => {
    const details = [
      {
        lineId: 1,
        instrument: { name: 'STI ETF', shortName: 'STI' },
        assetClass: 'Equity',
        market: 'SGX',
        weightage: 50,
      },
    ];
    render(<AllocationTable details={details as unknown as PortfolioTemplateDetail[]} />);
  });
});

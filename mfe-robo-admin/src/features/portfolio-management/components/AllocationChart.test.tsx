import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AllocationChart } from './AllocationChart';

vi.mock('highcharts', () => ({
  default: {},
}));

vi.mock('highcharts-react-official', () => ({
  default: () => <div data-testid="highcharts-mock">Chart</div>,
}));

describe('AllocationChart', () => {
  it('renders empty message when no data', () => {
    render(<AllocationChart data={[]} />);
    expect(screen.getByText('No allocation data')).toBeInTheDocument();
  });

  it('renders chart when data provided', () => {
    render(
      <AllocationChart
        data={[
          { name: 'STI', weight: 50 },
          { name: 'ABF', weight: 50 },
        ]}
      />,
    );
    expect(screen.getByTestId('highcharts-mock')).toBeInTheDocument();
  });
});

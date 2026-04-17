import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AllocationFormTable } from './AllocationFormTable';

vi.mock('../../instruments/hooks/useInstruments', () => ({
  useInstruments: () => ({ data: { data: [] }, isLoading: false }),
}));

describe('AllocationFormTable', () => {
  it('renders empty state', () => {
    render(<AllocationFormTable allocations={[]} onChange={vi.fn()} />);
    expect(screen.getByText(/No allocations yet/)).toBeInTheDocument();
  });

  it('renders add row button', () => {
    render(<AllocationFormTable allocations={[]} onChange={vi.fn()} />);
    expect(screen.getByText('+ Add Row')).toBeInTheDocument();
  });
});

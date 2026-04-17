import { render } from '@testing-library/react';
import { describe, it } from 'vitest';

import type { AccountMovement } from '../types/holdings.types';
import { MovementHistoryTable } from './MovementHistoryTable';

describe('MovementHistoryTable', () => {
  it('renders loading state', () => {
    render(<MovementHistoryTable movements={[]} isLoading={true} />);
  });

  it('renders empty state', () => {
    render(<MovementHistoryTable movements={[]} isLoading={false} />);
  });

  it('renders with data', () => {
    const movements = [
      {
        id: '1',
        type: 'deposit',
        amount: 1000,
        currency: 'SGD',
        description: 'Initial deposit',
        date: '2024-01-15',
      },
    ];
    render(
      <MovementHistoryTable
        movements={movements as unknown as AccountMovement[]}
        isLoading={false}
      />,
    );
  });
});

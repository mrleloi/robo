import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { StaffDashboard } from './StaffDashboard';

vi.mock('../hooks/useDashboard', () => ({
  useClientCount: () => ({ data: 0, isLoading: false }),
  useHoldingsCount: () => ({ data: 0, isLoading: false }),
}));

describe('StaffDashboard', () => {
  it('renders without crashing', () => {
    renderWithProviders(<StaffDashboard />);
  });
});

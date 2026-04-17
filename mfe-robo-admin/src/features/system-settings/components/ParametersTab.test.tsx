import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { ParametersTab } from './ParametersTab';

vi.mock('../../../core/auth/hooks/useHasPermission', () => ({
  useHasPermission: () => false,
}));

vi.mock('../hooks/useSettings', () => ({
  useParameters: () => ({ data: [], isLoading: false }),
}));

describe('ParametersTab', () => {
  it('renders without crashing', () => {
    renderWithProviders(<ParametersTab />);
  });
});

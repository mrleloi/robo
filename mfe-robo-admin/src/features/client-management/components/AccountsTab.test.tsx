import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { AccountsTab } from './AccountsTab';

vi.mock('../../../core/api/apiManager', () => ({
  apiManager: {
    get: vi.fn().mockResolvedValue({ accounts: [] }),
  },
}));

describe('AccountsTab', () => {
  it('renders without crashing', () => {
    renderWithProviders(<AccountsTab clientId="1" />);
  });
});

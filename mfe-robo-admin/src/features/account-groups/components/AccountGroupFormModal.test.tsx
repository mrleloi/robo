import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { AccountGroupFormModal } from './AccountGroupFormModal';

describe('AccountGroupFormModal', () => {
  it('renders without crashing when closed', () => {
    renderWithProviders(
      <AccountGroupFormModal isOpen={false} onClose={vi.fn()} onSubmit={vi.fn()} />,
    );
  });

  it('renders without crashing when open', () => {
    renderWithProviders(
      <AccountGroupFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />,
    );
  });
});

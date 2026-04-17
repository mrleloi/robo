import { renderWithProviders, screen } from '@/test/utils/render';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BulkImportUsersModal } from './BulkImportUsersModal';

vi.mock('../hooks/useUsers', () => ({
  useBulkImportUsers: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('BulkImportUsersModal', () => {
  it('renders without crashing when closed', () => {
    renderWithProviders(<BulkImportUsersModal isOpen={false} onClose={vi.fn()} />);
  });

  it('renders import mode options with correct ids', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    renderWithProviders(<BulkImportUsersModal isOpen={true} onClose={vi.fn()} />);

    // Open import mode select - default is "Operations" for department but "create" for mode
    const trigger = screen.getByRole('button', { name: /import mode/i });
    await user.click(trigger);

    expect(await screen.findByRole('option', { name: /create only/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /create and update/i })).toBeInTheDocument();
  });
});

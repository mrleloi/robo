import { renderWithProviders, screen } from '@/test/utils/render';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { InstrumentFormModal } from './InstrumentFormModal';

describe('InstrumentFormModal', () => {
  it('renders without crashing when closed', () => {
    renderWithProviders(
      <InstrumentFormModal isOpen={false} onClose={vi.fn()} onSubmit={vi.fn()} />,
    );
  });

  it('renders asset class options with correct ids', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    renderWithProviders(<InstrumentFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />);

    // Open asset class select
    const trigger = screen.getByRole('button', { name: /asset class/i });
    await user.click(trigger);

    expect(await screen.findByRole('option', { name: 'Equity' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Bond' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'REIT' })).toBeInTheDocument();
  });
});

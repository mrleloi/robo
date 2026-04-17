import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TrCodeFormModal } from './TrCodeFormModal';

const mockAgents = [
  { id: 'agent-uuid-1', name: 'Trading Agent', shortName: 'TA' },
  { id: 'agent-uuid-2', name: null, shortName: null },
];

describe('TrCodeFormModal', () => {
  it('renders form when open', () => {
    render(<TrCodeFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} agents={[]} />);
    expect(screen.getByText('Add TR Code')).toBeInTheDocument();
  });

  it('renders agent options with correct ids', async () => {
    const user = userEvent.setup();
    render(
      <TrCodeFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        agents={mockAgents as never}
      />,
    );

    // Open agent select
    const trigger = screen.getByRole('button', { name: /agent/i });
    await user.click(trigger);

    // Verify options render - first with name, second falls back to id
    expect(await screen.findByRole('option', { name: 'Trading Agent' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'agent-uuid-2' })).toBeInTheDocument();
  });
});

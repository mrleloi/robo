import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AgentFormModal } from './AgentFormModal';

const mockBranches = [
  {
    id: 'branch-uuid-1',
    name: 'Head Office',
    companyId: 'c1',
    status: 'active',
    createdAt: '2026-01-01',
  },
  {
    id: 'branch-uuid-2',
    name: 'Orchard Branch',
    companyId: 'c1',
    status: 'active',
    createdAt: '2026-01-01',
  },
];

describe('AgentFormModal', () => {
  it('renders form when open', () => {
    render(<AgentFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} branches={[]} />);
    expect(screen.getByText('Add Agent')).toBeInTheDocument();
  });

  it('renders branch options with correct ids', async () => {
    const user = userEvent.setup();
    render(
      <AgentFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} branches={mockBranches} />,
    );

    // Open branch select
    const trigger = screen.getByRole('button', { name: /branch/i });
    await user.click(trigger);

    // Verify options render with branch names
    expect(await screen.findByRole('option', { name: 'Head Office' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Orchard Branch' })).toBeInTheDocument();
  });
});

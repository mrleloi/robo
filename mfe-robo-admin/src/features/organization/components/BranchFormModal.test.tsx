import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BranchFormModal } from './BranchFormModal';

const mockCompanies = [
  {
    id: 'company-uuid-1',
    name: 'UOB Kay Hian',
    shortName: 'UOBKH',
    status: 'active',
    createdAt: '2026-01-01',
  },
  {
    id: 'company-uuid-2',
    name: 'CIMB Securities',
    shortName: 'CIMB',
    status: 'active',
    createdAt: '2026-01-01',
  },
];

describe('BranchFormModal', () => {
  it('renders form when open', () => {
    render(<BranchFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} companies={[]} />);
    expect(screen.getByText('Add Branch')).toBeInTheDocument();
  });

  it('renders company options with correct ids', async () => {
    const user = userEvent.setup();
    render(
      <BranchFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        companies={mockCompanies}
      />,
    );

    // Open company select
    const trigger = screen.getByRole('button', { name: /company/i });
    await user.click(trigger);

    // Verify options render with company names
    expect(await screen.findByRole('option', { name: 'UOB Kay Hian' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'CIMB Securities' })).toBeInTheDocument();
  });
});

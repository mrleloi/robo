import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RequestActionModal } from './RequestActionModal';

const actions = {
  approve: {
    label: 'Approve Request',
    color: 'success' as const,
    prompt: 'Are you sure?',
  },
  reject: {
    label: 'Reject Request',
    color: 'danger' as const,
    requiresText: true,
    textLabel: 'Reason (required)',
    prompt: 'Please provide a reason.',
  },
};

describe('RequestActionModal', () => {
  it('renders nothing when no active action', () => {
    const { container } = render(
      <RequestActionModal
        activeAction={null}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        actions={actions}
      />,
    );
    expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument();
  });

  it('renders modal for approve action', () => {
    render(
      <RequestActionModal
        activeAction="approve"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        actions={actions}
      />,
    );
    expect(screen.getByText('Approve Request')).toBeInTheDocument();
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('renders modal for reject action with text input', () => {
    render(
      <RequestActionModal
        activeAction="reject"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        actions={actions}
      />,
    );
    expect(screen.getByText('Reject Request')).toBeInTheDocument();
    expect(screen.getByText('Please provide a reason.')).toBeInTheDocument();
  });

  it('renders cancel button', () => {
    render(
      <RequestActionModal
        activeAction="approve"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        actions={actions}
      />,
    );
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });
});

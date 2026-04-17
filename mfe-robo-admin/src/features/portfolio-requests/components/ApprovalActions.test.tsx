import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApprovalActions } from './ApprovalActions';

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('ApprovalActions', () => {
  const defaultProps = {
    status: 'pending_approval' as const,
    onApprove: vi.fn(),
    onReject: vi.fn(),
    onConfirm: vi.fn(),
  };

  it('renders approve and reject buttons for pending_approval', () => {
    render(<ApprovalActions {...defaultProps} />);
    expect(screen.getByText('Approve')).toBeInTheDocument();
    expect(screen.getByText('Reject')).toBeInTheDocument();
  });

  it('renders confirm button for approved status', () => {
    render(<ApprovalActions {...defaultProps} status="approved" />);
    expect(screen.getByText('Confirm')).toBeInTheDocument();
  });

  it('renders nothing for completed status', () => {
    const { container } = render(<ApprovalActions {...defaultProps} status="completed" />);
    expect(container.querySelector('button')).toBeNull();
  });
});

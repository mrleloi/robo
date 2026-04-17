import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApprovalBar } from './ApprovalBar';

vi.mock('../auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('ApprovalBar', () => {
  const defaultProps = {
    selectedCount: 2,
    onApprove: vi.fn(),
    onReject: vi.fn(),
    permission: 'test:approve',
    entityLabel: 'test',
  };

  it('returns null when selectedCount is 0', () => {
    const { container } = render(<ApprovalBar {...defaultProps} selectedCount={0} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders approve and reject buttons', () => {
    render(<ApprovalBar {...defaultProps} />);
    expect(screen.getByText('Approve Selected')).toBeInTheDocument();
    expect(screen.getByText('Reject Selected')).toBeInTheDocument();
  });
});

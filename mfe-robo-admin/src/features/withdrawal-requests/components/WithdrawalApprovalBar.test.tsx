import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { WithdrawalApprovalBar } from './WithdrawalApprovalBar';

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('WithdrawalApprovalBar', () => {
  it('renders approve and reject when selectedCount > 0', () => {
    render(<WithdrawalApprovalBar selectedCount={1} onApprove={vi.fn()} onReject={vi.fn()} />);
    expect(screen.getByText('Approve Selected')).toBeInTheDocument();
    expect(screen.getByText('Reject Selected')).toBeInTheDocument();
  });
});

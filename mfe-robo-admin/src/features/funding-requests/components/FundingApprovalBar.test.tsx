import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FundingApprovalBar } from './FundingApprovalBar';

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('FundingApprovalBar', () => {
  it('renders approve and reject when selectedCount > 0', () => {
    render(<FundingApprovalBar selectedCount={1} onApprove={vi.fn()} onReject={vi.fn()} />);
    expect(screen.getByText('Approve Selected')).toBeInTheDocument();
    expect(screen.getByText('Reject Selected')).toBeInTheDocument();
  });
});

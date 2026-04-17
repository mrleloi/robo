import { ApprovalBar } from '../../../core/components/ApprovalBar';

interface WithdrawalApprovalBarProps {
  readonly selectedCount: number;
  readonly onApprove: (notes?: string) => void;
  readonly onReject: (reason: string) => void;
  readonly isLoading?: boolean;
}

export function WithdrawalApprovalBar(props: WithdrawalApprovalBarProps) {
  return (
    <ApprovalBar
      {...props}
      permission="withdraw-requests:approve"
      entityLabel="withdrawal"
      showApproveNotes
    />
  );
}

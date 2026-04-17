import { ApprovalBar } from '../../../core/components/ApprovalBar';

interface FundingApprovalBarProps {
  readonly selectedCount: number;
  readonly onApprove: () => void;
  readonly onReject: (reason: string) => void;
  readonly isLoading?: boolean;
}

export function FundingApprovalBar(props: FundingApprovalBarProps) {
  return <ApprovalBar {...props} permission="funding-requests:approve" entityLabel="funding" />;
}

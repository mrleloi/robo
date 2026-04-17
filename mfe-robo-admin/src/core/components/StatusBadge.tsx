import { Chip } from '@heroui/react';

import type { StatusColor } from '../constants/statusColors';

const STATUS_MAP: Record<string, StatusColor> = {
  // Approval workflow (UPPER_CASE)
  APPROVED: 'success',
  PROCESSED: 'accent',
  COMPLETED: 'success',
  CONFIRMED: 'success',

  REJECTED: 'danger',
  CANCELLED: 'default',
  FAILED: 'danger',

  PENDING_APPROVAL: 'warning',
  PENDING_CONFIRMATION: 'warning',
  PROCESSING: 'warning',
  PENDING: 'warning',
  DRAFT: 'warning',

  // Approval workflow (lowercase)
  approved: 'success',
  completed: 'accent',
  confirmed: 'success',
  active: 'success',

  rejected: 'danger',
  cancelled: 'default',
  failed: 'danger',

  pending_approval: 'warning',
  pending_user_confirmation: 'warning',
  processing: 'default',
  pending: 'warning',
  draft: 'default',
  rebalancing: 'warning',
  closed: 'default',

  // Other
  archived: 'default',
  inactive: 'default',
};

interface StatusBadgeProps {
  readonly status: string;
  readonly size?: 'sm' | 'md' | 'lg';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const color = STATUS_MAP[status] ?? 'default';
  const label = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <Chip size={size} color={color} variant="soft">
      {label}
    </Chip>
  );
}

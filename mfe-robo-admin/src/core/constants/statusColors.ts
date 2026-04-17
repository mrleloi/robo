export type StatusColor = 'success' | 'danger' | 'warning' | 'default' | 'accent';

export type BasicStatusColor = 'success' | 'danger' | 'warning' | 'default';

export const requestStatusColorMap: Record<string, StatusColor> = {
  draft: 'default',
  pending_user_confirmation: 'warning',
  pending_approval: 'warning',
  approved: 'success',
  rejected: 'danger',
  processing: 'default',
  completed: 'accent',
  cancelled: 'default',
  failed: 'danger',
};

export const riskLevelColorMap: Record<string, BasicStatusColor> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
};

export const instrumentStatusColorMap: Record<string, BasicStatusColor> = {
  active: 'success',
  inactive: 'danger',
  pending: 'warning',
  suspended: 'default',
  closed: 'default',
};

export const importStatusColorMap: Record<string, BasicStatusColor> = {
  COMPLETED: 'success',
  FAILED: 'danger',
  PROCESSING: 'warning',
  PENDING: 'default',
  SUCCESS: 'success',
  ERROR: 'danger',
};

/** Shared request status filter options used across funding, withdrawal, and portfolio request list pages. */
export const requestStatusOptions = [
  { label: 'All', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'Pending Confirmation', value: 'pending_user_confirmation' },
  { label: 'Pending Approval', value: 'pending_approval' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Processing', value: 'processing' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

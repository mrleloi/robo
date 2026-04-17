export const RISK_CHIP_COLOR: Record<string, 'success' | 'warning' | 'danger'> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
};

export const RISK_LABEL: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  active: 'Active',
  rebalancing: 'Rebalancing',
  closed: 'Closed',
};

export const STATUS_CHIP_COLOR: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
  draft: 'default',
  active: 'success',
  rebalancing: 'warning',
  closed: 'danger',
};

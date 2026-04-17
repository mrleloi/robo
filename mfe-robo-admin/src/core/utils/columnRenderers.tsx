import { Chip } from '@heroui/react';

import { StatusBadge } from '../components/StatusBadge';
import { riskLevelColorMap } from '../constants/statusColors';

/** Shared column render function for currency + amount display. */
export function renderAmount(value: unknown, row: { currency?: string }) {
  const amount = value as string;
  return amount ? `${row.currency ?? ''} ${Number(amount).toLocaleString()}` : '-';
}

/** Shared column render function for status badges. */
export function renderStatusBadge(value: unknown) {
  return <StatusBadge status={(value as string) ?? ''} />;
}

/** Shared column render function for date values. */
export function renderDate(value: unknown) {
  return value ? new Date(value as string).toLocaleDateString() : '-';
}

/** Shared column render function for nullable string values. */
export function renderOptionalText(value: unknown) {
  return (value as string) ?? '-';
}

/** Maps backend risk-level enum values to user-facing strategy labels. */
export const RISK_LABEL: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

/** Shared column render function for risk level chips. */
export function renderRiskLevel(value: unknown) {
  const level = value as string;
  return (
    <Chip color={riskLevelColorMap[level] ?? 'default'} variant="soft" size="sm">
      {RISK_LABEL[level] ?? level}
    </Chip>
  );
}

/** Shared risk level filter options (includes "All" for filters). */
export const riskLevelOptions = [
  { label: 'All', value: '' },
  { label: 'Conservative', value: 'low' },
  { label: 'Moderate', value: 'medium' },
  { label: 'Aggressive', value: 'high' },
];

/** Risk level options for form selects (no "All" entry). */
export const riskLevelFormOptions = [
  { label: 'Conservative', value: 'low' },
  { label: 'Moderate', value: 'medium' },
  { label: 'Aggressive', value: 'high' },
];

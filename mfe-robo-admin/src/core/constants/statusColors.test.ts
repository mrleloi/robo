import { describe, expect, it } from 'vitest';

import {
  importStatusColorMap,
  instrumentStatusColorMap,
  requestStatusColorMap,
  requestStatusOptions,
  riskLevelColorMap,
} from './statusColors';

describe('statusColors', () => {
  it('requestStatusColorMap has expected keys', () => {
    expect(requestStatusColorMap.approved).toBe('success');
    expect(requestStatusColorMap.rejected).toBe('danger');
    expect(requestStatusColorMap.pending_approval).toBe('warning');
    expect(requestStatusColorMap.draft).toBe('default');
    expect(requestStatusColorMap.completed).toBe('accent');
  });

  it('riskLevelColorMap has expected keys', () => {
    expect(riskLevelColorMap.low).toBe('success');
    expect(riskLevelColorMap.medium).toBe('warning');
    expect(riskLevelColorMap.high).toBe('danger');
  });

  it('instrumentStatusColorMap has expected keys', () => {
    expect(instrumentStatusColorMap.active).toBe('success');
    expect(instrumentStatusColorMap.inactive).toBe('danger');
    expect(instrumentStatusColorMap.pending).toBe('warning');
  });

  it('importStatusColorMap has expected keys', () => {
    expect(importStatusColorMap.COMPLETED).toBe('success');
    expect(importStatusColorMap.FAILED).toBe('danger');
    expect(importStatusColorMap.PROCESSING).toBe('warning');
  });

  it('requestStatusOptions has expected entries', () => {
    expect(requestStatusOptions).toHaveLength(9);
    expect(requestStatusOptions[0]).toEqual({ label: 'All', value: '' });
    expect(requestStatusOptions.find((o) => o.value === 'approved')).toBeDefined();
  });
});

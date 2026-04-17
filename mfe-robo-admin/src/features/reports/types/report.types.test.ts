import { describe, expect, it } from 'vitest';

import { REPORT_COLUMNS, REPORT_TYPES } from './report.types';

describe('report.types', () => {
  it('exports REPORT_TYPES array', () => {
    expect(REPORT_TYPES).toBeInstanceOf(Array);
    expect(REPORT_TYPES.length).toBeGreaterThan(0);
    expect(REPORT_TYPES[0]).toHaveProperty('id');
    expect(REPORT_TYPES[0]).toHaveProperty('name');
  });

  it('exports REPORT_COLUMNS for each report type', () => {
    for (const report of REPORT_TYPES) {
      const columns = REPORT_COLUMNS[report.id];
      expect(columns).toBeInstanceOf(Array);
      expect(columns.length).toBeGreaterThan(0);
    }
  });
});

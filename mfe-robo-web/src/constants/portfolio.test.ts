import { describe, expect, it } from 'vitest';

import { RISK_CHIP_COLOR, RISK_LABEL } from './portfolio';

describe('portfolio constants', () => {
  describe('RISK_CHIP_COLOR', () => {
    it('should map risk levels to chip colors', () => {
      expect(RISK_CHIP_COLOR.low).toBe('success');
      expect(RISK_CHIP_COLOR.medium).toBe('warning');
      expect(RISK_CHIP_COLOR.high).toBe('danger');
    });

    it('should return undefined for unknown risk levels', () => {
      expect(RISK_CHIP_COLOR['unknown']).toBeUndefined();
    });
  });

  describe('RISK_LABEL', () => {
    it('should map risk levels to display labels', () => {
      expect(RISK_LABEL.low).toBe('Conservative');
      expect(RISK_LABEL.medium).toBe('Moderate');
      expect(RISK_LABEL.high).toBe('Aggressive');
    });

    it('should return undefined for unknown risk levels', () => {
      expect(RISK_LABEL['unknown']).toBeUndefined();
    });
  });
});

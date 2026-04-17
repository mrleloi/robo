import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  renderAmount,
  renderDate,
  renderOptionalText,
  renderRiskLevel,
  renderStatusBadge,
  RISK_LABEL,
  riskLevelFormOptions,
  riskLevelOptions,
} from './columnRenderers';

describe('columnRenderers', () => {
  describe('renderAmount', () => {
    it('formats currency and amount', () => {
      const result = renderAmount('1000', { currency: 'USD' });
      expect(result).toContain('USD');
      expect(result).toContain('1,000');
    });

    it('returns dash for empty amount', () => {
      expect(renderAmount('', {})).toBe('-');
      expect(renderAmount(null, {})).toBe('-');
    });

    it('returns dash for undefined amount', () => {
      expect(renderAmount(undefined, {})).toBe('-');
    });

    it('formats amount with missing currency using empty prefix', () => {
      const result = renderAmount('500', {});
      expect(result).toBe(' 500');
    });

    it('formats amount when currency is explicitly undefined', () => {
      const result = renderAmount('2000', { currency: undefined });
      expect(result).toBe(' 2,000');
    });
  });

  describe('renderStatusBadge', () => {
    it('renders status badge element', () => {
      const { container } = render(<>{renderStatusBadge('approved')}</>);
      expect(container.textContent?.toLowerCase()).toContain('approved');
    });

    it('handles empty status', () => {
      const { container } = render(<>{renderStatusBadge('')}</>);
      expect(container).toBeTruthy();
    });

    it.each([null, undefined])('handles %s status', (status) => {
      const { container } = render(<>{renderStatusBadge(status)}</>);
      expect(container).toBeTruthy();
    });
  });

  describe('renderDate', () => {
    it('formats date string', () => {
      const result = renderDate('2024-01-15T00:00:00Z');
      expect(result).toBeTruthy();
      expect(result).not.toBe('-');
    });

    it('returns dash for null', () => {
      expect(renderDate(null)).toBe('-');
      expect(renderDate('')).toBe('-');
    });

    it('returns dash for undefined', () => {
      expect(renderDate(undefined)).toBe('-');
    });
  });

  describe('renderOptionalText', () => {
    it('returns string value', () => {
      expect(renderOptionalText('hello')).toBe('hello');
    });

    it('returns dash for null', () => {
      expect(renderOptionalText(null)).toBe('-');
    });

    it('returns dash for undefined', () => {
      expect(renderOptionalText(undefined)).toBe('-');
    });

    it('returns empty string as-is (not dash)', () => {
      expect(renderOptionalText('')).toBe('');
    });
  });

  describe('renderRiskLevel', () => {
    function renderRisk(level: string | null | undefined) {
      return render(<>{renderRiskLevel(level)}</>).container;
    }

    it.each([
      ['low', 'Conservative'],
      ['medium', 'Moderate'],
      ['high', 'Aggressive'],
      ['unknown_level', 'unknown_level'],
    ])('renders %s as %s', (level, expected) => {
      expect(renderRisk(level).textContent).toContain(expected);
    });

    it.each([undefined, null])('handles %s risk level', (level) => {
      expect(renderRisk(level)).toBeTruthy();
    });
  });

  describe('RISK_LABEL', () => {
    it.each([
      ['low', 'Conservative'],
      ['medium', 'Moderate'],
      ['high', 'Aggressive'],
    ])('maps %s to %s', (key, label) => {
      expect(RISK_LABEL[key]).toBe(label);
    });

    it('returns undefined for unknown keys', () => {
      expect(RISK_LABEL['unknown']).toBeUndefined();
    });
  });

  describe('riskLevelOptions', () => {
    it('has expected options', () => {
      expect(riskLevelOptions).toHaveLength(4);
      expect(riskLevelOptions[0]).toEqual({ label: 'All', value: '' });
    });
  });

  describe('riskLevelFormOptions', () => {
    it('has three options without All', () => {
      expect(riskLevelFormOptions).toHaveLength(3);
    });

    it('does not include an All option', () => {
      const allOption = riskLevelFormOptions.find((o) => o.value === '');
      expect(allOption).toBeUndefined();
    });

    it('contains conservative, moderate, and aggressive', () => {
      expect(riskLevelFormOptions).toEqual([
        { label: 'Conservative', value: 'low' },
        { label: 'Moderate', value: 'medium' },
        { label: 'Aggressive', value: 'high' },
      ]);
    });
  });
});

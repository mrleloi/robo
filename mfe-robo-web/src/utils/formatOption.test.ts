import { describe, expect, it } from 'vitest';

import { formatOptionValue } from './formatOption';

describe('formatOptionValue', () => {
  it('should format snake_case to Title Case', () => {
    expect(formatOptionValue('investment_goal')).toBe('Investment goal');
  });

  it('should handle single word', () => {
    expect(formatOptionValue('income')).toBe('Income');
  });

  it('should handle multiple underscores', () => {
    expect(formatOptionValue('long_term_growth')).toBe('Long term growth');
  });

  it('should handle empty string', () => {
    expect(formatOptionValue('')).toBe('');
  });

  it('should handle uppercase input', () => {
    expect(formatOptionValue('AGGRESSIVE')).toBe('Aggressive');
  });

  it('should handle mixed case input', () => {
    expect(formatOptionValue('Risk_PROFILE')).toBe('Risk profile');
  });
});

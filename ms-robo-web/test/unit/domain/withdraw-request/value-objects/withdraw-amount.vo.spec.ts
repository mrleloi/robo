import { WithdrawAmount } from '@core/domain/withdraw-request/value-objects/withdraw-amount.vo';
import { InvalidAmountError } from '@core/domain/withdraw-request/errors';
import Decimal from 'decimal.js';

describe('WithdrawAmount Value Object', () => {
  describe('create', () => {
    it('should create amount from number', () => {
      const amount = WithdrawAmount.create(1000, 'SGD');

      expect(amount.value.toNumber()).toBe(1000);
      expect(amount.currency).toBe('SGD');
    });

    it('should create amount from Decimal', () => {
      const amount = WithdrawAmount.create(new Decimal(1500.5), 'USD');

      expect(amount.value.toNumber()).toBe(1500.5);
      expect(amount.currency).toBe('USD');
    });

    it('should create amount from string', () => {
      const amount = WithdrawAmount.create('2500.75', 'EUR');

      expect(amount.value.toNumber()).toBe(2500.75);
      expect(amount.currency).toBe('EUR');
    });

    it('should normalize currency to uppercase', () => {
      const amount = WithdrawAmount.create(1000, 'sgd');

      expect(amount.currency).toBe('SGD');
    });

    it('should trim currency whitespace', () => {
      const amount = WithdrawAmount.create(1000, '  USD  ');

      expect(amount.currency).toBe('USD');
    });

    it('should throw error for zero amount', () => {
      expect(() => WithdrawAmount.create(0, 'SGD')).toThrow(InvalidAmountError);
    });

    it('should throw error for negative amount', () => {
      expect(() => WithdrawAmount.create(-100, 'SGD')).toThrow(
        InvalidAmountError,
      );
    });

    it('should throw error for NaN', () => {
      expect(() => WithdrawAmount.create(NaN, 'SGD')).toThrow(
        InvalidAmountError,
      );
    });

    it('should throw error for invalid string number', () => {
      // Decimal.js throws its own error for invalid strings
      expect(() => WithdrawAmount.create('not-a-number', 'SGD')).toThrow();
    });

    it('should throw error for empty currency', () => {
      expect(() => WithdrawAmount.create(1000, '')).toThrow(InvalidAmountError);
    });

    it('should throw error for whitespace-only currency', () => {
      expect(() => WithdrawAmount.create(1000, '   ')).toThrow(
        InvalidAmountError,
      );
    });
  });

  describe('displayValue', () => {
    it('should format display value correctly', () => {
      const amount = WithdrawAmount.create(1000.5, 'SGD');

      expect(amount.displayValue).toBe('SGD 1000.50');
    });

    it('should show two decimal places', () => {
      const amount = WithdrawAmount.create(1000, 'USD');

      expect(amount.displayValue).toBe('USD 1000.00');
    });
  });

  describe('isGreaterThan', () => {
    it('should return true when greater', () => {
      const amount1 = WithdrawAmount.create(1000, 'SGD');
      const amount2 = WithdrawAmount.create(500, 'SGD');

      expect(amount1.isGreaterThan(amount2)).toBe(true);
    });

    it('should return false when less', () => {
      const amount1 = WithdrawAmount.create(500, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'SGD');

      expect(amount1.isGreaterThan(amount2)).toBe(false);
    });

    it('should return false when equal', () => {
      const amount1 = WithdrawAmount.create(1000, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'SGD');

      expect(amount1.isGreaterThan(amount2)).toBe(false);
    });

    it('should throw error for different currencies', () => {
      const amount1 = WithdrawAmount.create(1000, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'USD');

      expect(() => amount1.isGreaterThan(amount2)).toThrow(
        'Cannot compare amounts with different currencies',
      );
    });
  });

  describe('isLessThanOrEqual', () => {
    it('should return true when less', () => {
      const amount1 = WithdrawAmount.create(500, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'SGD');

      expect(amount1.isLessThanOrEqual(amount2)).toBe(true);
    });

    it('should return true when equal', () => {
      const amount1 = WithdrawAmount.create(1000, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'SGD');

      expect(amount1.isLessThanOrEqual(amount2)).toBe(true);
    });

    it('should return false when greater', () => {
      const amount1 = WithdrawAmount.create(1500, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'SGD');

      expect(amount1.isLessThanOrEqual(amount2)).toBe(false);
    });

    it('should throw error for different currencies', () => {
      const amount1 = WithdrawAmount.create(1000, 'SGD');
      const amount2 = WithdrawAmount.create(1000, 'USD');

      expect(() => amount1.isLessThanOrEqual(amount2)).toThrow(
        'Cannot compare amounts with different currencies',
      );
    });
  });
});

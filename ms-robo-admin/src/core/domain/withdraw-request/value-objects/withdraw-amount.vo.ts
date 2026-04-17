import { ValueObject } from '@core/domain/shared';
import { Decimal } from 'decimal.js';
import { InvalidAmountError } from '../errors';

interface WithdrawAmountProps {
  value: Decimal;
  currency: string;
}

/**
 * Withdraw Amount Value Object
 *
 * Represents a monetary amount for withdrawal with its currency.
 * Ensures the amount is always positive and valid.
 */
export class WithdrawAmount extends ValueObject<WithdrawAmountProps> {
  private constructor(props: WithdrawAmountProps) {
    super(props);
  }

  get value(): Decimal {
    return this.props.value;
  }

  get currency(): string {
    return this.props.currency;
  }

  get displayValue(): string {
    return `${this.props.currency} ${this.props.value.toFixed(2)}`;
  }

  /**
   * Create a new WithdrawAmount from a value and currency
   */
  static create(
    value: Decimal | number | string,
    currency: string,
  ): WithdrawAmount {
    const decimalValue = value instanceof Decimal ? value : new Decimal(value);

    if (decimalValue.isNaN()) {
      throw new InvalidAmountError('Amount is not a valid number');
    }

    if (decimalValue.isNegative() || decimalValue.isZero()) {
      throw new InvalidAmountError('Amount must be greater than zero');
    }

    if (!currency?.trim()) {
      throw new InvalidAmountError('Currency is required');
    }

    return new WithdrawAmount({
      value: decimalValue,
      currency: currency.toUpperCase().trim(),
    });
  }

  /**
   * Check if this amount is greater than another
   */
  isGreaterThan(other: WithdrawAmount): boolean {
    if (this.currency !== other.currency) {
      throw new Error('Cannot compare amounts with different currencies');
    }
    return this.value.greaterThan(other.value);
  }

  /**
   * Check if this amount is less than or equal to another
   */
  isLessThanOrEqual(other: WithdrawAmount): boolean {
    if (this.currency !== other.currency) {
      throw new Error('Cannot compare amounts with different currencies');
    }
    return this.value.lessThanOrEqualTo(other.value);
  }
}

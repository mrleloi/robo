import { Decimal } from 'decimal.js';

export type AmountErrorFactory = (message: string) => Error;

export function validatePositiveAmount(
  amount: Decimal | number | string,
  errorFactory: AmountErrorFactory,
): void {
  const decimalAmount =
    amount instanceof Decimal ? amount : new Decimal(amount);

  if (decimalAmount.isNaN()) {
    throw errorFactory('Amount is not a valid number');
  }

  if (decimalAmount.isNegative() || decimalAmount.isZero()) {
    throw errorFactory('Amount must be greater than zero');
  }
}

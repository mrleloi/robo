import { ValueTransformer } from 'typeorm';
import { Decimal } from 'decimal.js';

/**
 * TypeORM transformer for Decimal.js values
 * Converts between PostgreSQL NUMERIC and Decimal.js instances
 */
export class DecimalTransformer implements ValueTransformer {
  /**
   * Transform Decimal to string for database storage
   */
  to(value: Decimal | null | undefined): string | null {
    if (value === null || value === undefined) {
      return null;
    }
    return value.toString();
  }

  /**
   * Transform database string to Decimal instance
   */
  from(value: string | null | undefined): Decimal | null {
    if (value === null || value === undefined) {
      return null;
    }
    return new Decimal(value);
  }
}

import { DecimalTransformer } from '@persistence/transformers/decimal.transformer';
import { Decimal } from 'decimal.js';

describe('DecimalTransformer', () => {
  let transformer: DecimalTransformer;

  beforeEach(() => {
    transformer = new DecimalTransformer();
  });

  describe('to', () => {
    it('should return null for null input', () => {
      expect(transformer.to(null)).toBeNull();
    });

    it('should return null for undefined input', () => {
      expect(transformer.to(undefined)).toBeNull();
    });

    it('should convert a positive Decimal to string', () => {
      const value = new Decimal('123.45');
      expect(transformer.to(value)).toBe('123.45');
    });

    it('should convert zero Decimal to string', () => {
      const value = new Decimal(0);
      expect(transformer.to(value)).toBe('0');
    });

    it('should convert a negative Decimal to string', () => {
      const value = new Decimal('-99.99');
      expect(transformer.to(value)).toBe('-99.99');
    });

    it('should preserve high precision values', () => {
      const value = new Decimal('1.123456789012345678');
      expect(transformer.to(value)).toBe('1.123456789012345678');
    });
  });

  describe('from', () => {
    it('should return null for null input', () => {
      expect(transformer.from(null)).toBeNull();
    });

    it('should return null for undefined input', () => {
      expect(transformer.from(undefined)).toBeNull();
    });

    it('should convert a valid numeric string to Decimal', () => {
      const result = transformer.from('123.45');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.equals(new Decimal('123.45'))).toBe(true);
    });

    it('should convert zero string to Decimal', () => {
      const result = transformer.from('0');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.isZero()).toBe(true);
    });

    it('should convert a negative string to Decimal', () => {
      const result = transformer.from('-50.5');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.equals(new Decimal('-50.5'))).toBe(true);
    });
  });
});

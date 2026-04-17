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

    it('should convert a Decimal to string', () => {
      const decimal = new Decimal('123.456');
      expect(transformer.to(decimal)).toBe('123.456');
    });

    it('should convert zero Decimal to string', () => {
      const decimal = new Decimal(0);
      expect(transformer.to(decimal)).toBe('0');
    });

    it('should convert negative Decimal to string', () => {
      const decimal = new Decimal('-99.99');
      expect(transformer.to(decimal)).toBe('-99.99');
    });

    it('should preserve high precision', () => {
      const decimal = new Decimal('1.1234567890123456789');
      expect(transformer.to(decimal)).toBe('1.1234567890123456789');
    });
  });

  describe('from', () => {
    it('should return null for null input', () => {
      expect(transformer.from(null)).toBeNull();
    });

    it('should return null for undefined input', () => {
      expect(transformer.from(undefined)).toBeNull();
    });

    it('should convert a string to Decimal', () => {
      const result = transformer.from('123.456');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.toString()).toBe('123.456');
    });

    it('should convert zero string to Decimal', () => {
      const result = transformer.from('0');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.isZero()).toBe(true);
    });

    it('should convert negative string to Decimal', () => {
      const result = transformer.from('-99.99');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.isNegative()).toBe(true);
      expect(result!.toString()).toBe('-99.99');
    });

    it('should preserve high precision from string', () => {
      const result = transformer.from('1.1234567890123456789');
      expect(result).toBeInstanceOf(Decimal);
      expect(result!.toString()).toBe('1.1234567890123456789');
    });
  });
});

import { ValueObject } from '@core/domain/shared/value-object.base';

interface TestProps {
  value: string;
  count: number;
}

class TestValueObject extends ValueObject<TestProps> {
  constructor(props: TestProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }
}

describe('ValueObject', () => {
  describe('constructor', () => {
    it('should freeze props', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(Object.isFrozen((vo as any).props)).toBe(true);
    });
  });

  describe('equals', () => {
    it('should return true for value objects with same props', () => {
      const vo1 = new TestValueObject({ value: 'test', count: 1 });
      const vo2 = new TestValueObject({ value: 'test', count: 1 });
      expect(vo1.equals(vo2)).toBe(true);
    });

    it('should return false for value objects with different props', () => {
      const vo1 = new TestValueObject({ value: 'test', count: 1 });
      const vo2 = new TestValueObject({ value: 'other', count: 2 });
      expect(vo1.equals(vo2)).toBe(false);
    });

    it('should return false when comparing with null', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(vo.equals(null as any)).toBe(false);
    });

    it('should return false when comparing with undefined', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(vo.equals(undefined as any)).toBe(false);
    });

    it('should return true when comparing same instance', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(vo.equals(vo)).toBe(true);
    });
  });
});

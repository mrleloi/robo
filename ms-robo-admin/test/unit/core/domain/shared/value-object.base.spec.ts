import { ValueObject } from '@core/domain/shared/value-object.base';

// Create a concrete class for testing the abstract ValueObject
interface TestValueObjectProps {
  value: string;
  number: number;
}

class TestValueObject extends ValueObject<TestValueObjectProps> {
  constructor(props: TestValueObjectProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  get number(): number {
    return this.props.number;
  }
}

describe('ValueObject', () => {
  describe('constructor', () => {
    it('should freeze the props to make them immutable', () => {
      // Arrange
      const props = { value: 'test', number: 42 };

      // Act
      const vo = new TestValueObject(props);

      // Assert
      expect(Object.isFrozen((vo as any).props)).toBe(true);
    });

    it('should preserve props values', () => {
      // Arrange
      const props = { value: 'test', number: 42 };

      // Act
      const vo = new TestValueObject(props);

      // Assert
      expect(vo.value).toBe('test');
      expect(vo.number).toBe(42);
    });
  });

  describe('equals', () => {
    it('should return false when comparing with null', () => {
      // Arrange
      const vo = new TestValueObject({ value: 'test', number: 42 });

      // Act & Assert
      expect(vo.equals(null as any)).toBe(false);
    });

    it('should return false when comparing with undefined', () => {
      // Arrange
      const vo = new TestValueObject({ value: 'test', number: 42 });

      // Act & Assert
      expect(vo.equals(undefined as any)).toBe(false);
    });

    it('should return true when comparing with itself', () => {
      // Arrange
      const vo = new TestValueObject({ value: 'test', number: 42 });

      // Act & Assert
      expect(vo.equals(vo)).toBe(true);
    });

    it('should return true when comparing value objects with same props', () => {
      // Arrange
      const vo1 = new TestValueObject({ value: 'test', number: 42 });
      const vo2 = new TestValueObject({ value: 'test', number: 42 });

      // Act & Assert
      expect(vo1.equals(vo2)).toBe(true);
    });

    it('should return false when comparing value objects with different props', () => {
      // Arrange
      const vo1 = new TestValueObject({ value: 'test', number: 42 });
      const vo2 = new TestValueObject({ value: 'different', number: 42 });

      // Act & Assert
      expect(vo1.equals(vo2)).toBe(false);
    });

    it('should return false when one prop differs', () => {
      // Arrange
      const vo1 = new TestValueObject({ value: 'test', number: 42 });
      const vo2 = new TestValueObject({ value: 'test', number: 100 });

      // Act & Assert
      expect(vo1.equals(vo2)).toBe(false);
    });
  });
});

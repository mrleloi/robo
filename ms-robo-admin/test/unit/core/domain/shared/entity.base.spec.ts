import { EntityBase } from '@core/domain/shared/entity.base';

// Create a concrete class for testing the abstract EntityBase
class TestEntity extends EntityBase<string> {
  public value: string;

  constructor(id: string, value: string, createdAt?: Date, updatedAt?: Date) {
    super(id, createdAt, updatedAt);
    this.value = value;
  }
}

describe('EntityBase', () => {
  describe('constructor', () => {
    it('should set id from constructor parameter', () => {
      // Act
      const entity = new TestEntity('123', 'test');

      // Assert
      expect(entity.id).toBe('123');
    });

    it('should set createdAt to current date when not provided', () => {
      // Arrange
      const before = new Date();

      // Act
      const entity = new TestEntity('123', 'test');

      // Assert
      const after = new Date();
      expect(entity.createdAt.getTime()).toBeGreaterThanOrEqual(
        before.getTime(),
      );
      expect(entity.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('should set updatedAt to current date when not provided', () => {
      // Arrange
      const before = new Date();

      // Act
      const entity = new TestEntity('123', 'test');

      // Assert
      const after = new Date();
      expect(entity.updatedAt.getTime()).toBeGreaterThanOrEqual(
        before.getTime(),
      );
      expect(entity.updatedAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('should use provided createdAt date', () => {
      // Arrange
      const createdAt = new Date('2024-01-01');

      // Act
      const entity = new TestEntity('123', 'test', createdAt);

      // Assert
      expect(entity.createdAt).toEqual(createdAt);
    });

    it('should use provided updatedAt date', () => {
      // Arrange
      const createdAt = new Date('2024-01-01');
      const updatedAt = new Date('2024-01-02');

      // Act
      const entity = new TestEntity('123', 'test', createdAt, updatedAt);

      // Assert
      expect(entity.updatedAt).toEqual(updatedAt);
    });
  });

  describe('equals', () => {
    it('should return false when comparing with null', () => {
      // Arrange
      const entity = new TestEntity('123', 'test');

      // Act & Assert
      expect(entity.equals(null as any)).toBe(false);
    });

    it('should return false when comparing with undefined', () => {
      // Arrange
      const entity = new TestEntity('123', 'test');

      // Act & Assert
      expect(entity.equals(undefined as any)).toBe(false);
    });

    it('should return true when comparing with itself', () => {
      // Arrange
      const entity = new TestEntity('123', 'test');

      // Act & Assert
      expect(entity.equals(entity)).toBe(true);
    });

    it('should return true when comparing entities with same id', () => {
      // Arrange
      const entity1 = new TestEntity('123', 'test1');
      const entity2 = new TestEntity('123', 'test2');

      // Act & Assert
      expect(entity1.equals(entity2)).toBe(true);
    });

    it('should return false when comparing entities with different ids', () => {
      // Arrange
      const entity1 = new TestEntity('123', 'test');
      const entity2 = new TestEntity('456', 'test');

      // Act & Assert
      expect(entity1.equals(entity2)).toBe(false);
    });
  });
});

import { EntityHelper } from '@shared/utils/entity-helper';

// Create a concrete class for testing
class TestEntity extends EntityHelper {
  id: number;
  name: string;
}

describe('EntityHelper', () => {
  describe('setEntityName', () => {
    it('should set __entity to the constructor name', () => {
      // Arrange
      const entity = new TestEntity();

      // Act
      entity.setEntityName();

      // Assert
      expect(entity.__entity).toBe('TestEntity');
    });
  });

  describe('toJSON', () => {
    it('should return plain object representation', () => {
      // Arrange
      const entity = new TestEntity();
      entity.id = 1;
      entity.name = 'Test';

      // Act
      const result = entity.toJSON();

      // Assert
      expect(result).toEqual({
        id: 1,
        name: 'Test',
      });
    });

    it('should include __entity when set', () => {
      // Arrange
      const entity = new TestEntity();
      entity.id = 1;
      entity.name = 'Test';
      entity.setEntityName();

      // Act
      const result = entity.toJSON();

      // Assert
      expect(result.__entity).toBe('TestEntity');
    });
  });
});

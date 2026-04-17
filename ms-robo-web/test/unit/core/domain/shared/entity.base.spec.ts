import { EntityBase } from '@core/domain/shared/entity.base';

class TestEntity extends EntityBase<string> {
  constructor(id: string, createdAt?: Date, updatedAt?: Date) {
    super(id, createdAt, updatedAt);
  }
}

describe('EntityBase', () => {
  describe('constructor', () => {
    it('should set id, createdAt and updatedAt', () => {
      const now = new Date();
      const entity = new TestEntity('1', now, now);
      expect(entity.id).toBe('1');
      expect(entity.createdAt).toBe(now);
      expect(entity.updatedAt).toBe(now);
    });

    it('should default createdAt and updatedAt to current date when not provided', () => {
      const before = new Date();
      const entity = new TestEntity('1');
      const after = new Date();
      expect(entity.createdAt.getTime()).toBeGreaterThanOrEqual(
        before.getTime(),
      );
      expect(entity.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(entity.updatedAt.getTime()).toBeGreaterThanOrEqual(
        before.getTime(),
      );
      expect(entity.updatedAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe('equals', () => {
    it('should return true when comparing same instance', () => {
      const entity = new TestEntity('1');
      expect(entity.equals(entity)).toBe(true);
    });

    it('should return true when entities have same id', () => {
      const entity1 = new TestEntity('1');
      const entity2 = new TestEntity('1');
      expect(entity1.equals(entity2)).toBe(true);
    });

    it('should return false when entities have different ids', () => {
      const entity1 = new TestEntity('1');
      const entity2 = new TestEntity('2');
      expect(entity1.equals(entity2)).toBe(false);
    });

    it('should return false when comparing with null', () => {
      const entity = new TestEntity('1');
      expect(entity.equals(null as any)).toBe(false);
    });

    it('should return false when comparing with undefined', () => {
      const entity = new TestEntity('1');
      expect(entity.equals(undefined as any)).toBe(false);
    });
  });
});

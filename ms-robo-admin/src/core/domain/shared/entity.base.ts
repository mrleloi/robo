/**
 * Base class for all domain entities.
 * Provides common properties and equality comparison.
 */
export abstract class EntityBase<TId = number> {
  public readonly id: TId;
  public readonly createdAt: Date;
  public updatedAt: Date;

  protected constructor(id: TId, createdAt?: Date, updatedAt?: Date) {
    this.id = id;
    this.createdAt = createdAt ?? new Date();
    this.updatedAt = updatedAt ?? new Date();
  }

  public equals(other: EntityBase<TId>): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (this === other) {
      return true;
    }
    return this.id === other.id;
  }
}

import { FieldPropertyEntity } from '@persistence/entities';

/**
 * Abstract repository for FieldProperty (lookup values).
 * Used for managing enumeration/dropdown values like Status, AssetClass, etc.
 */
export abstract class FieldPropertyRepository {
  abstract findById(id: string): Promise<FieldPropertyEntity | null>;
  abstract findByType(type: string): Promise<FieldPropertyEntity[]>;
  abstract findByTypeAndValue(
    type: string,
    value: string,
  ): Promise<FieldPropertyEntity | null>;
  abstract findDefault(type: string): Promise<FieldPropertyEntity | null>;
  abstract findAll(): Promise<FieldPropertyEntity[]>;
  abstract create(
    data: Partial<FieldPropertyEntity>,
  ): Promise<FieldPropertyEntity>;
  abstract update(
    id: string,
    data: Partial<FieldPropertyEntity>,
  ): Promise<FieldPropertyEntity>;
  abstract delete(id: string): Promise<void>;
  abstract softDelete(id: string): Promise<void>;
}

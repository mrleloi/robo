import { Column, Entity, Index, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';

/**
 * MstFieldProperty - Lookup/Enum values for the system.
 * Used for storing enumeration values like Status, AssetClass, TransactionType, etc.
 * This allows dynamic configuration of dropdown values without code changes.
 *
 * Aligned with UTrade Robo: MstFieldProperty
 */
@Entity('field_properties')
@Unique('uk_field_property_type_value', ['type', 'value'])
export class FieldPropertyEntity extends AuditableEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_field_property_type')
  @Column({ type: 'varchar', length: 50 })
  type: string; // e.g., 'AssetClass', 'TransactionType', 'Status', 'Market', 'RiskLevel'

  @Column({ type: 'varchar', length: 200 })
  value: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'int', nullable: true })
  sequence: number | null;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault: boolean;
}

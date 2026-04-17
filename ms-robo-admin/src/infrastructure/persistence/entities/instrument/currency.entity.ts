import { Column, Entity, PrimaryColumn } from 'typeorm';
import { AuditableEntity } from '../base';

/**
 * MstCurrency - Currency reference entity.
 * Stores currency codes and names.
 *
 * Aligned with UTrade Robo: MstCurrency
 */
@Entity('currencies')
export class CurrencyEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 5 })
  code: string; // ISO 4217 code (e.g., 'USD', 'SGD', 'BHD')

  @Column({ type: 'varchar', length: 5 })
  name: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;
}

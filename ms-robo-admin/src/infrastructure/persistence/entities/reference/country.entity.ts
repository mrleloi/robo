import { Column, Entity, PrimaryColumn } from 'typeorm';
import { AuditableEntity } from '../base';

/**
 * MstCountry - Country reference entity.
 * Stores country codes and names.
 *
 * Aligned with UTrade Robo: MstCountry
 */
@Entity('countries')
export class CountryEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 5 })
  code: string; // ISO 3166-1 alpha-2 (e.g., 'SG', 'US', 'BH')

  @Column({ type: 'varchar', length: 255 })
  name: string;
}

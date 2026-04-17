import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { AuditableEntity } from '../base';

/**
 * PublicHoliday - Public holiday reference entity.
 * Stores public holidays per country for business day calculations.
 */
@Entity('public_holidays')
@Index('idx_public_holiday_date', ['date'])
@Index('idx_public_holiday_country_year', ['countryCode', 'year'])
export class PublicHolidayEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({
    name: 'country_code',
    type: 'varchar',
    length: 10,
    default: 'SG',
  })
  countryCode: string;

  @Column({ type: 'int' })
  year: number;
}

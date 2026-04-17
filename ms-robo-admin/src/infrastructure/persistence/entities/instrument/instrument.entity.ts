import {
  Entity,
  PrimaryColumn,
  Column,
  OneToMany,
  Index,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import {
  RiskLevel,
  AssetClass,
  Market,
  EntityStatus,
  InstrumentType,
} from '../enums';
import type { PriceEntity } from './price.entity';
import type { AccountHoldingEntity } from '../holdings/account-holding.entity';
import type { PortfolioDetailEntity } from '../portfolio/portfolio-detail.entity';
import type { AccountMovementEntity } from '../holdings/account-movement.entity';

/**
 * MstInstrument - Financial Instrument entity.
 * Represents securities like stocks, bonds, mutual funds, ETFs.
 *
 * Aligned with UTrade Robo: MstInstrument
 */
@Entity('instruments')
export class InstrumentEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'short_name', type: 'varchar', length: 200 })
  shortName: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Index('idx_instrument_ticker')
  @Column({ type: 'varchar', length: 100, nullable: true })
  ticker: string | null;

  @Index('idx_instrument_asset_class')
  @Column({
    name: 'asset_class',
    type: 'enum',
    enum: AssetClass,
    nullable: true,
  })
  assetClass: AssetClass | null;

  @Index('idx_instrument_market')
  @Column({
    type: 'enum',
    enum: Market,
    nullable: true,
  })
  market: Market | null;

  @Column({
    name: 'product_class',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  productClass: string | null;

  @Column({
    name: 'product_type',
    type: 'enum',
    enum: InstrumentType,
    nullable: true,
  })
  productType: InstrumentType | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  sector: string | null; // FK to FieldProperty (e.g., 'Technology', 'Finance')

  @Column({
    name: 'risk_level',
    type: 'enum',
    enum: RiskLevel,
    nullable: true,
  })
  riskLevel: RiskLevel | null;

  @Index('idx_instrument_currency')
  @Column({ type: 'varchar', length: 5, nullable: true })
  currency: string | null; // ISO 4217

  @Index('idx_instrument_isin')
  @Column({ type: 'varchar', length: 100, nullable: true })
  isin: string | null;

  @Column({ type: 'int', nullable: true })
  size: number | null; // Lot size / contract size

  @Column({ name: 'expiry_date', type: 'date', nullable: true })
  expiryDate: Date | null; // For derivatives

  @Index('idx_instrument_status')
  @Column({
    type: 'enum',
    enum: EntityStatus,
    nullable: true,
  })
  status: EntityStatus | null;

  // Relationships
  @OneToMany('PriceEntity', 'instrument')
  prices?: Relation<PriceEntity[]>;

  @OneToMany('AccountHoldingEntity', 'instrument')
  holdings?: Relation<AccountHoldingEntity[]>;

  @OneToMany('PortfolioDetailEntity', 'instrument')
  portfolioDetails?: Relation<PortfolioDetailEntity[]>;

  @OneToMany('AccountMovementEntity', 'instrument')
  movements?: Relation<AccountMovementEntity[]>;
}

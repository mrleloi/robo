import { Column } from 'typeorm';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers/decimal.transformer';
import { BaseCurrencyRateColumns } from './base-currency-rate-columns';

/**
 * Abstract base class providing transaction detail and FBT amount columns.
 * Extends BaseCurrencyRateColumns to also include currency/rate fields.
 *
 * Shared by: ImpAccMovementEntity, AccountMovementEntity.
 * Not a concrete @Entity() - TypeORM inherits @Column() decorators from parent classes.
 */
export abstract class BaseMovementAmountColumns extends BaseCurrencyRateColumns {
  @Column({ name: 'trans_code', type: 'varchar', length: 10, nullable: true })
  transCode: string | null;

  @Column({
    name: 'trans_sub_code',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  transSubCode: string | null;

  @Column({
    name: 'trans_ref_suffix',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  transRefSuffix: string | null;

  @Column({ name: 'trans_desc', type: 'varchar', length: 500, nullable: true })
  transDesc: string | null;

  @Column({ name: 'settle_mode', type: 'varchar', length: 10, nullable: true })
  settleMode: string | null;

  @Column({ name: 'charge_code', type: 'varchar', length: 10, nullable: true })
  chargeCode: string | null;

  @Column({
    name: 'counter_party',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  counterParty: string | null;

  @Column({
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  quantity: Decimal | null;

  @Column({
    name: 'f_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fPrice: Decimal | null;

  @Column({
    name: 'f_brokerage',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fBrokerage: Decimal | null;

  @Column({
    name: 'f_charges',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fCharges: Decimal | null;

  @Column({
    name: 'f_amount',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fAmount: Decimal | null;

  @Column({
    name: 'b_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bPrice: Decimal | null;

  @Column({
    name: 'b_brokerage',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bBrokerage: Decimal | null;

  @Column({
    name: 'b_charges',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bCharges: Decimal | null;

  @Column({
    name: 'b_amount',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bAmount: Decimal | null;

  @Column({
    name: 't_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  tPrice: Decimal | null;

  @Column({
    name: 't_brokerage',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  tBrokerage: Decimal | null;

  @Column({
    name: 't_charges',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  tCharges: Decimal | null;

  @Column({
    name: 't_amount',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  tAmount: Decimal | null;

  @Column({ name: 'prc_date', type: 'timestamp', nullable: true })
  prcDate: Date | null;

  @Column({ name: 'rel_doc_no', type: 'varchar', length: 50, nullable: true })
  relDocNo: string | null;

  @Column({ name: 'e_trans_code', type: 'varchar', length: 20, nullable: true })
  eTransCode: string | null;

  @Column({ name: 'e_desc', type: 'varchar', length: 500, nullable: true })
  eDesc: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}

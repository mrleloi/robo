import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  Unique,
  Relation,
} from 'typeorm';
import { TradeSource, OrderStatus } from '../enums';
import { BaseMovementAmountColumns } from '../base/base-movement-amount-columns';
import type { AccountEntity } from '../account/account.entity';
import type { AgentEntity } from '../organization/agent.entity';
import type { InstrumentEntity } from '../instrument/instrument.entity';

/**
 * TrnAccMovement - Account Movement/Transaction entity.
 * Aligned with UTrade Robo: TrnAccMovement
 */
@Entity('account_movements')
@Index('idx_acc_movt_trans_code', ['transCode'])
@Unique('uk_acc_movement', [
  'tradeSource',
  'accountId',
  'lastBizDate',
  'transRefCode',
])
export class AccountMovementEntity extends BaseMovementAmountColumns {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'import_code', type: 'varchar', length: 20, nullable: true })
  importCode: string | null;

  @Index('idx_acc_movt_trade_source')
  @Column({ name: 'trade_source', type: 'enum', enum: TradeSource })
  tradeSource: TradeSource;

  @Index('idx_acc_movt_account')
  @Column({ name: 'account_id', type: 'varchar', length: 20 })
  accountId: string;

  @Index('idx_acc_movt_biz_date')
  @Column({ name: 'last_biz_date', type: 'timestamp' })
  lastBizDate: Date;

  @Index('idx_acc_movt_trans_ref')
  @Column({ name: 'trans_ref_code', type: 'varchar', length: 50 })
  transRefCode: string;

  @Column({ name: 'agent_id', type: 'varchar', length: 20, nullable: true })
  agentId: string | null;

  @Index('idx_acc_movt_instrument')
  @Column({
    name: 'instrument_id',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  instrumentId: string | null;

  @Column({ name: 'due_date', type: 'timestamp', nullable: true })
  dueDate: Date | null;

  @Index('idx_acc_movt_status')
  @Column({
    name: 'trans_status',
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  transStatus: OrderStatus;

  @Column({ name: 'parent_id', type: 'varchar', length: 20, nullable: true })
  parentId: string | null;

  @ManyToOne('AccountEntity', 'movements')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;

  @ManyToOne('AgentEntity', 'movements')
  @JoinColumn({ name: 'agent_id' })
  agent?: Relation<AgentEntity>;

  @ManyToOne('InstrumentEntity', 'movements')
  @JoinColumn({ name: 'instrument_id' })
  instrument?: Relation<InstrumentEntity>;

  @ManyToOne('AccountMovementEntity', 'children')
  @JoinColumn({ name: 'parent_id' })
  parent?: Relation<AccountMovementEntity>;

  @OneToMany('AccountMovementEntity', 'parent')
  children?: Relation<AccountMovementEntity[]>;
}

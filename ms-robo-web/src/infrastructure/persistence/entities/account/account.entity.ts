import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { EntityStatus } from '../enums';
import type { AccountGroupEntity } from './account-group.entity';
import type { AgentEntity } from '../organization/agent.entity';
import type { ContactEntity } from '../organization/contact.entity';
import type { ClientAccountEntity } from './client-account.entity';
import type { AccountHoldingEntity } from '../holdings/account-holding.entity';
import type { AccountBalanceEntity } from '../holdings/account-balance.entity';
import type { AccountMovementEntity } from '../holdings/account-movement.entity';
import type { QuestionSubmissionEntity } from '../questionnaire';
import type { AccountRequestEntity } from './account-request.entity';
import type { TrCodeAccountEntity } from '../organization/tr-code-account.entity';

/**
 * MstAccount - Investment Account entity.
 * Accounts belong to an Agent and hold client investments.
 *
 * Aligned with UTrade Robo: MstAccount
 */
@Entity('accounts')
export class AccountEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_account_agent')
  @Column({ name: 'agent_id', type: 'varchar', length: 20, nullable: true })
  agentId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({ name: 'short_name', type: 'varchar', length: 70, nullable: true })
  shortName: string | null;

  @Index('idx_account_group')
  @Column({ name: 'account_group_id', type: 'varchar', length: 20 })
  accountGroupId: string;

  @Column({
    name: 'external_account_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  externalAccountId: string | null; // External system reference

  @Column({ name: 'open_date', type: 'date', nullable: true })
  openDate: Date | null;

  @Column({ name: 'contact_id', type: 'varchar', length: 20, nullable: true })
  contactId: string | null;

  @Index('idx_account_status')
  @Column({
    type: 'enum',
    enum: EntityStatus,
    default: EntityStatus.ACTIVE,
  })
  status: EntityStatus;

  @Column({
    name: 'statement_print_type',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  statementPrintType: string | null;

  @Column({
    name: 'bank_account_number',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  bankAccountNumber: string | null;

  @Column({
    name: 'bank_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  bankName: string | null;

  @Column({
    name: 'bank_code',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  bankCode: string | null;

  @Column({
    name: 'beneficiary_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  beneficiaryName: string | null;

  // Relationships
  @ManyToOne('AgentEntity', 'accounts')
  @JoinColumn({ name: 'agent_id' })
  agent?: Relation<AgentEntity>;

  @ManyToOne('AccountGroupEntity', 'accounts')
  @JoinColumn({ name: 'account_group_id' })
  accountGroup?: Relation<AccountGroupEntity>;

  @ManyToOne('ContactEntity', 'accounts')
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<ContactEntity>;

  @OneToMany('ClientAccountEntity', 'account')
  clientAccounts?: Relation<ClientAccountEntity[]>;

  @OneToMany('AccountHoldingEntity', 'account')
  holdings?: Relation<AccountHoldingEntity[]>;

  @OneToMany('AccountBalanceEntity', 'account')
  balances?: Relation<AccountBalanceEntity[]>;

  @OneToMany('AccountMovementEntity', 'account')
  movements?: Relation<AccountMovementEntity[]>;

  @OneToMany('QuestionSubmissionEntity', 'account')
  submissions?: Relation<QuestionSubmissionEntity[]>;

  @OneToMany('AccountRequestEntity', 'account')
  requests?: Relation<AccountRequestEntity[]>;

  @OneToMany('TrCodeAccountEntity', 'account')
  trCodeAccounts?: Relation<TrCodeAccountEntity[]>;
}

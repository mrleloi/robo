import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { TrCodeEntity } from './tr-code.entity';
import type { AccountEntity } from '../account/account.entity';

/**
 * TrCodeAccount - Join entity linking TR Codes to Accounts.
 * An Account is tagged to a TR Code (not directly to a Client).
 * One TR Code can manage multiple Accounts.
 * One Account can belong to multiple TR Codes (rare but supported).
 *
 * Data model: TrCode 1──→ N TrCodeAccount N←──1 Account
 */
@Entity('tr_code_accounts')
@Unique('uq_tr_code_account', ['trCodeId', 'accountId'])
export class TrCodeAccountEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_tr_code_account_tr_code')
  @Column({ name: 'tr_code_id', type: 'varchar', length: 20 })
  trCodeId: string;

  @Index('idx_tr_code_account_account')
  @Column({ name: 'account_id', type: 'varchar', length: 20 })
  accountId: string;

  // Relationships
  @ManyToOne('TrCodeEntity', 'trCodeAccounts')
  @JoinColumn({ name: 'tr_code_id' })
  trCode?: Relation<TrCodeEntity>;

  @ManyToOne('AccountEntity', 'trCodeAccounts')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;
}

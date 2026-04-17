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
import type { ClientEntity } from './client.entity';
import type { AccountEntity } from './account.entity';

/**
 * MstClntAccount - Client-Account relationship (many-to-many).
 * Links clients to their accounts with approval mode and priority.
 *
 * Aligned with UTrade Robo: MstClntAccount
 */
@Entity('client_accounts')
@Unique('uk_client_account', ['clientId', 'accountId'])
export class ClientAccountEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_clnt_acc_client')
  @Column({ name: 'client_id', type: 'varchar', length: 20 })
  clientId: string;

  @Index('idx_clnt_acc_account')
  @Column({ name: 'account_id', type: 'varchar', length: 20 })
  accountId: string;

  @Column({ name: 'approve_mode', type: 'varchar', length: 20 })
  approveMode: string; // e.g., 'Single', 'Joint', 'Any'

  @Column({ type: 'int' })
  priority: number; // Order of approval

  // Relationships
  @ManyToOne('ClientEntity', 'clientAccounts')
  @JoinColumn({ name: 'client_id' })
  client?: Relation<ClientEntity>;

  @ManyToOne('AccountEntity', 'clientAccounts')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;
}

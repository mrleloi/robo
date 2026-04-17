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
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers';
import { EntityStatus } from '../enums';
import type { ContactEntity } from '../organization/contact.entity';
import type { UserEntity } from '../identity/user.entity';
import type { ClientAccountEntity } from './client-account.entity';

/**
 * MstClient - Client entity.
 * Clients are the end customers who own accounts.
 *
 * Aligned with UTrade Robo: MstClient
 */
@Entity('clients')
export class ClientEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({ name: 'short_name', type: 'varchar', length: 70, nullable: true })
  shortName: string | null;

  @Index('idx_client_nric')
  @Column({ type: 'varchar', length: 30, nullable: true })
  nric: string | null; // National ID

  @Column({ name: 'passport_no', type: 'varchar', length: 30, nullable: true })
  passportNo: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender: string | null; // FK to FieldProperty

  @Column({ type: 'varchar', length: 20, nullable: true })
  race: string | null; // FK to FieldProperty

  @Column({ type: 'varchar', length: 20, nullable: true })
  religion: string | null; // FK to FieldProperty

  @Column({ type: 'varchar', length: 5, nullable: true })
  country: string | null;

  @Column({
    name: 'annual_income',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  annualIncome: Decimal | null;

  @Column({ name: 'epf_no', type: 'varchar', length: 20, nullable: true })
  epfNo: string | null;

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth: Date | null;

  @Column({ name: 'contact_id', type: 'varchar', length: 20, nullable: true })
  contactId: string | null;

  @Index('idx_client_user')
  @Column({ name: 'user_id', type: 'varchar', length: 20, nullable: true })
  userId: string | null; // Link to User account for login

  @Index('idx_client_status')
  @Column({
    type: 'enum',
    enum: EntityStatus,
    default: EntityStatus.ACTIVE,
  })
  status: EntityStatus;

  // Relationships
  @ManyToOne('ContactEntity', 'clients')
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<ContactEntity>;

  @ManyToOne('UserEntity', 'clients')
  @JoinColumn({ name: 'user_id' })
  user?: Relation<UserEntity>;

  @OneToMany('ClientAccountEntity', 'client')
  clientAccounts?: Relation<ClientAccountEntity[]>;
}

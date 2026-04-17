import {
  Entity,
  PrimaryColumn,
  Column,
  Index,
  OneToMany,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { CompanyEntity } from './company.entity';
import type { BranchEntity } from './branch.entity';
import type { AgentEntity } from './agent.entity';
import type { ClientEntity } from '../account/client.entity';
import type { AccountEntity } from '../account/account.entity';

/**
 * MstContact - Contact information entity.
 * Stores contact details for companies, branches, agents, clients.
 *
 * Aligned with UTrade Robo: MstContact
 */
@Entity('contacts')
export class ContactEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'rel_code', type: 'varchar', length: 20, nullable: true })
  relCode: string | null; // Related entity code

  @Column({ name: 'tel1_country', type: 'varchar', length: 5, nullable: true })
  tel1Country: string | null;

  @Column({ type: 'varchar', length: 25, nullable: true })
  tel1: string | null;

  @Column({ name: 'tel2_country', type: 'varchar', length: 5, nullable: true })
  tel2Country: string | null;

  @Column({ type: 'varchar', length: 25, nullable: true })
  tel2: string | null;

  @Column({ name: 'fax_no', type: 'varchar', length: 25, nullable: true })
  faxNo: string | null;

  @Index('idx_contact_email')
  @Column({ type: 'varchar', length: 100, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  addr1: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr2: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr3: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr4: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr5: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  postcode: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  state: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  country: string | null;

  // Reverse relationships
  @OneToMany('CompanyEntity', 'contact')
  companies?: Relation<CompanyEntity[]>;

  @OneToMany('BranchEntity', 'contact')
  branches?: Relation<BranchEntity[]>;

  @OneToMany('AgentEntity', 'contact')
  agents?: Relation<AgentEntity[]>;

  @OneToMany('ClientEntity', 'contact')
  clients?: Relation<ClientEntity[]>;

  @OneToMany('AccountEntity', 'contact')
  accounts?: Relation<AccountEntity[]>;
}

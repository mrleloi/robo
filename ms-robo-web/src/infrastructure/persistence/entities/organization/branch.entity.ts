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
import type { CompanyEntity } from './company.entity';
import type { ContactEntity } from './contact.entity';
import type { AgentEntity } from './agent.entity';

/**
 * MstBranch - Branch entity.
 * Branches belong to a Company.
 *
 * Aligned with UTrade Robo: MstBranch
 */
@Entity('branches')
export class BranchEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_branch_company')
  @Column({ name: 'company_id', type: 'varchar', length: 20 })
  companyId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'old_name', type: 'varchar', length: 40, nullable: true })
  oldName: string | null;

  @Column({ name: 'contact_id', type: 'varchar', length: 20, nullable: true })
  contactId: string | null;

  // Relationships
  @ManyToOne('CompanyEntity', 'branches')
  @JoinColumn({ name: 'company_id' })
  company?: Relation<CompanyEntity>;

  @ManyToOne('ContactEntity', 'branches')
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<ContactEntity>;

  @OneToMany('AgentEntity', 'branch')
  agents?: Relation<AgentEntity[]>;
}

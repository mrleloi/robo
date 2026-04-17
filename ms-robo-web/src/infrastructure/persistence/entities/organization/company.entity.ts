import {
  Entity,
  PrimaryColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { ContactEntity } from './contact.entity';
import type { PortfolioEntity } from '../portfolio/portfolio.entity';
import type { BranchEntity } from './branch.entity';
import type { QuestionEntity } from '../questionnaire/question.entity';

/**
 * MstCompany - Company/Firm entity.
 * Top level of the organizational hierarchy.
 *
 * Aligned with UTrade Robo: MstCompany
 */
@Entity('companies')
export class CompanyEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'register_no', type: 'varchar', length: 14, nullable: true })
  registerNo: string | null;

  @Column({ name: 'contact_id', type: 'varchar', length: 20, nullable: true })
  contactId: string | null;

  @Column({ name: 'logo_path', type: 'varchar', length: 255, nullable: true })
  logoPath: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string | null;

  // Relationships
  @ManyToOne('ContactEntity', 'companies')
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<ContactEntity>;

  @OneToMany('BranchEntity', 'company')
  branches?: Relation<BranchEntity[]>;

  @OneToMany('PortfolioEntity', 'company')
  portfolios?: Relation<PortfolioEntity[]>;

  @OneToMany('QuestionEntity', 'company')
  questions?: Relation<QuestionEntity[]>;
}

import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
  Relation,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import type { QuestionSubmissionEntity } from '../questionnaire';
import type {
  AgentEntity,
  CompanyEntity,
  ContactEntity,
} from '../organization';
import type { ClientEntity } from '../account';
import type { SessionEntity } from './session.entity';
import type { PortfolioEntity } from '../portfolio/portfolio.entity';
import type { AccountRequestEntity } from '../account/account-request.entity';
import type { RoleEntity } from '../authorization/role.entity';

@Entity('users')
export class UserEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: String, unique: true })
  username: string;

  @Exclude()
  @Column({ nullable: true })
  password?: string;

  @Index('idx_users_keycloak_subject_id')
  @Column({
    name: 'keycloak_subject_id',
    type: 'varchar',
    length: 255,
    nullable: true,
    unique: true,
  })
  keycloakSubjectId: string | null;

  @Index('idx_users_email')
  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Index('idx_users_reference_id')
  @Column({ name: 'reference_id', type: 'varchar', length: 50, nullable: true })
  referenceId: string | null;

  @Index()
  @Column({ type: String, nullable: true })
  firstName: string | null;

  @Index()
  @Column({ type: String, nullable: true })
  lastName: string | null;

  // RBAC role reference
  @Index('idx_users_role_id')
  @Column({ name: 'role_id', type: 'varchar', length: 20 })
  roleId: string;

  // Organization relationships (UTrade Robo alignment)
  @Column({ name: 'company_id', type: 'varchar', length: 20 })
  @Index('idx_user_company')
  companyId: string;

  @Column({ name: 'contact_id', type: 'varchar', length: 20, nullable: true })
  contactId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;

  // Organization relationships
  @ManyToOne('CompanyEntity', 'users')
  @JoinColumn({ name: 'company_id' })
  company?: Relation<CompanyEntity>;

  @ManyToOne('ContactEntity')
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<ContactEntity>;

  // RBAC role relationship
  @ManyToOne('RoleEntity')
  @JoinColumn({ name: 'role_id' })
  role?: Relation<RoleEntity>;

  // Inverse relationships to UTrade Robo entities
  @OneToMany('AgentEntity', 'user')
  agents?: Relation<AgentEntity[]>;

  @OneToMany('ClientEntity', 'user')
  clients?: Relation<ClientEntity[]>;

  @OneToMany('QuestionSubmissionEntity', 'user')
  submissions?: Relation<QuestionSubmissionEntity[]>;

  @OneToMany('SessionEntity', 'user')
  sessions?: Relation<SessionEntity[]>;

  @OneToMany('PortfolioEntity', 'user')
  portfolios?: Relation<PortfolioEntity[]>;

  @OneToMany('AccountRequestEntity', 'requester')
  requestedAccountRequests?: Relation<AccountRequestEntity[]>;

  @OneToMany('AccountRequestEntity', 'approver')
  approvedAccountRequests?: Relation<AccountRequestEntity[]>;
}

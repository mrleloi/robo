import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryColumn,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { RolePermissionEntity } from './role-permission.entity';

/**
 * User type categorization for role-based entity creation.
 * - agent: Creates Agent + Account (TradingRepresentative, Staff)
 * - client: Creates Client + Account (User)
 * - admin: No Agent/Client needed (BackOfficeUser, SystemAdministrator)
 */
export type UserType = 'agent' | 'client' | 'admin';

@Entity('roles')
export class RoleEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_role_name')
  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @Column({ name: 'display_name', type: 'varchar', length: 255 })
  displayName: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'is_system', type: 'boolean', default: false })
  isSystem: boolean;

  /**
   * User type categorization for entity creation logic.
   * Determines whether Agent, Client, or neither is created for users with this role.
   */
  @Index('idx_role_user_type')
  @Column({
    name: 'user_type',
    type: 'varchar',
    length: 20,
    default: 'client',
  })
  userType: UserType;

  @OneToMany('RolePermissionEntity', 'role')
  permissions?: Relation<RolePermissionEntity[]>;
}

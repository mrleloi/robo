import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Relation,
  Unique,
} from 'typeorm';
import type { RoleEntity } from './role.entity';

export type PermissionScope = 'global' | 'company' | 'branch' | 'own';

@Entity('role_permissions')
@Unique('uk_role_permission', ['roleId', 'permissionCode'])
export class RolePermissionEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_role_permission_role')
  @Column({ name: 'role_id', type: 'varchar', length: 20 })
  roleId: string;

  @Index('idx_role_permission_code')
  @Column({ name: 'permission_code', type: 'varchar', length: 100 })
  permissionCode: string;

  @Column({ type: 'varchar', length: 50 })
  resource: string;

  @Column({ type: 'varchar', length: 50 })
  action: string;

  @Column({ type: 'varchar', length: 20, default: 'global' })
  scope: PermissionScope;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne('RoleEntity', 'permissions', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role?: Relation<RoleEntity>;
}

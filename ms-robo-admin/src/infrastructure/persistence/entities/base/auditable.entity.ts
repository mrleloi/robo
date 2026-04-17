import {
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BaseEntity,
  DeleteDateColumn,
} from 'typeorm';
import { instanceToPlain } from 'class-transformer';

/**
 * Base entity with audit fields aligned with UTrade Robo schema pattern.
 * All tables include:
 * - deletedBy, deletedAt, deletedIp: Soft delete
 * - createdBy, createdAt, createdIp: Creation audit
 * - updatedBy, updatedAt, updatedIp: Update audit
 */
export abstract class AuditableEntity extends BaseEntity {
  __entity?: string;

  @Column({ name: 'created_by', type: 'varchar', length: 50, nullable: true })
  createdBy: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'created_ip', type: 'varchar', length: 50, nullable: true })
  createdIp: string;

  @Column({ name: 'updated_by', type: 'varchar', length: 50, nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date | null;

  @Column({ name: 'updated_ip', type: 'varchar', length: 50, nullable: true })
  updatedIp: string | null;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  toJSON() {
    return instanceToPlain(this);
  }
}

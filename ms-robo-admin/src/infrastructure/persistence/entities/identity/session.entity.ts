import {
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryColumn,
  DeleteDateColumn,
  Column,
  UpdateDateColumn,
  Relation,
  JoinColumn,
} from 'typeorm';
import { EntityHelper } from '@shared/utils';
import type { UserEntity } from './user.entity';

@Entity('sessions')
export class SessionEntity extends EntityHelper {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @ManyToOne('UserEntity', 'sessions', {
    eager: true,
  })
  @JoinColumn({ name: 'user_id' })
  @Index()
  user: Relation<UserEntity>;

  @Column()
  hash: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}

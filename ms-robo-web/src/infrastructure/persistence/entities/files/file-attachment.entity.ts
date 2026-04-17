import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('file_attachments')
export class FileAttachmentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_file_attachments_key', { unique: true })
  @Column({ type: 'varchar', length: 500, unique: true })
  key: string;

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType: string;

  @Column({ type: 'integer' })
  size: number;

  @Column({ type: 'text' })
  data: string; // base64 encoded

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

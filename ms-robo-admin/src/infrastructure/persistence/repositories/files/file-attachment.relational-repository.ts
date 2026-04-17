import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FileAttachmentEntity } from '@persistence/entities/files/file-attachment.entity';
import {
  FileAttachmentRepository,
  FileAttachmentData,
} from '../abstracts/file-attachment.repository';

@Injectable()
export class FileAttachmentRelationalRepository extends FileAttachmentRepository {
  constructor(
    @InjectRepository(FileAttachmentEntity)
    private readonly repository: Repository<FileAttachmentEntity>,
  ) {
    super();
  }

  async save(attachment: FileAttachmentData): Promise<void> {
    const entity = this.repository.create({
      key: attachment.key,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      size: attachment.size,
      data: attachment.data,
    });
    await this.repository.save(entity);
  }

  async findByKey(key: string): Promise<FileAttachmentData | null> {
    const entity = await this.repository.findOne({ where: { key } });
    if (!entity) return null;
    return {
      key: entity.key,
      fileName: entity.fileName,
      mimeType: entity.mimeType,
      size: entity.size,
      data: entity.data,
    };
  }

  async deleteByKey(key: string): Promise<void> {
    await this.repository.delete({ key });
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import {
  FileStoragePort,
  FileUploadResult,
} from '@core/application/shared/ports/file-storage.port';
import { AllConfigType } from '@infrastructure/config';
import { FileAttachmentRepository } from '@persistence/repositories/abstracts/file-attachment.repository';

@Injectable()
export class DatabaseStorageAdapter implements FileStoragePort {
  private readonly logger = new Logger(DatabaseStorageAdapter.name);
  private maxFileSize: number;
  private baseUrl: string;

  constructor(
    private readonly configService: ConfigService<AllConfigType>,
    private readonly fileAttachmentRepository: FileAttachmentRepository,
  ) {
    const storageConfig = this.configService.get('storage', { infer: true })!;
    const appConfig = this.configService.get('app', { infer: true })!;

    this.maxFileSize = storageConfig.databaseMaxFileSize;
    this.baseUrl = `${appConfig.backendDomain}/api/v1/files`;
  }

  async upload(
    file: Express.Multer.File,
    folder: string,
  ): Promise<FileUploadResult> {
    if (file.size > this.maxFileSize) {
      throw new Error(
        `File size ${file.size} exceeds maximum allowed size ${this.maxFileSize}`,
      );
    }

    const fileExtension = this.getFileExtension(file.originalname);
    const uniqueId = uuidv4();
    const key = `${folder}/${uniqueId}${fileExtension}`;

    const base64Data = file.buffer.toString('base64');

    await this.fileAttachmentRepository.save({
      key,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      data: base64Data,
    });

    this.logger.log(
      `File uploaded to database: key=${key}, size=${file.size}, mimeType=${file.mimetype}`,
    );

    return {
      key,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  async getPresignedUrl(
    key: string,
    _expiresIn: number = 3600,
  ): Promise<string> {
    // For database storage, return API endpoint URL
    // Note: expiresIn is ignored for database storage (could implement token-based expiry if needed)
    return `${this.baseUrl}/${encodeURIComponent(key)}`;
  }

  async delete(key: string): Promise<void> {
    try {
      await this.fileAttachmentRepository.deleteByKey(key);
      this.logger.log(`File deleted from database: key=${key}`);
    } catch (error) {
      this.logger.error(
        `Failed to delete file from database: key=${key}`,
        error,
      );
      throw error;
    }
  }

  private getFileExtension(filename: string): string {
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) {
      return '';
    }
    return filename.substring(lastDotIndex).toLowerCase();
  }
}

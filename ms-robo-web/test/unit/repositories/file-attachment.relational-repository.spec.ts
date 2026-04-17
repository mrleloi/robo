import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FileAttachmentRelationalRepository } from '@persistence/repositories/files/file-attachment.relational-repository';
import { FileAttachmentEntity } from '@persistence/entities/files/file-attachment.entity';
import { FileAttachmentData } from '@persistence/repositories/abstracts/file-attachment.repository';

describe('FileAttachmentRelationalRepository', () => {
  let repository: FileAttachmentRelationalRepository;
  let mockTypeOrmRepository: jest.Mocked<Repository<FileAttachmentEntity>>;

  beforeEach(async () => {
    mockTypeOrmRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<Repository<FileAttachmentEntity>>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileAttachmentRelationalRepository,
        {
          provide: getRepositoryToken(FileAttachmentEntity),
          useValue: mockTypeOrmRepository,
        },
      ],
    }).compile();

    repository = module.get<FileAttachmentRelationalRepository>(
      FileAttachmentRelationalRepository,
    );
  });

  describe('save', () => {
    it('should create and save a file attachment', async () => {
      const attachmentData: FileAttachmentData = {
        key: 'uploads/test-file.pdf',
        fileName: 'test-file.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        data: 'dGVzdCBjb250ZW50', // base64 encoded "test content"
      };

      const createdEntity = {
        ...attachmentData,
        id: 'uuid-123',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockTypeOrmRepository.create.mockReturnValue(createdEntity);
      mockTypeOrmRepository.save.mockResolvedValue(createdEntity);

      await repository.save(attachmentData);

      expect(mockTypeOrmRepository.create).toHaveBeenCalledWith({
        key: attachmentData.key,
        fileName: attachmentData.fileName,
        mimeType: attachmentData.mimeType,
        size: attachmentData.size,
        data: attachmentData.data,
      });
      expect(mockTypeOrmRepository.save).toHaveBeenCalledWith(createdEntity);
    });
  });

  describe('findByKey', () => {
    it('should return file attachment data when found', async () => {
      const fileKey = 'uploads/test-file.pdf';
      const entity: FileAttachmentEntity = {
        id: 'uuid-123',
        key: fileKey,
        fileName: 'test-file.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        data: 'dGVzdCBjb250ZW50',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockTypeOrmRepository.findOne.mockResolvedValue(entity);

      const result = await repository.findByKey(fileKey);

      expect(mockTypeOrmRepository.findOne).toHaveBeenCalledWith({
        where: { key: fileKey },
      });
      expect(result).toEqual({
        key: entity.key,
        fileName: entity.fileName,
        mimeType: entity.mimeType,
        size: entity.size,
        data: entity.data,
      });
    });

    it('should return null when file is not found', async () => {
      const fileKey = 'uploads/non-existent.pdf';

      mockTypeOrmRepository.findOne.mockResolvedValue(null);

      const result = await repository.findByKey(fileKey);

      expect(mockTypeOrmRepository.findOne).toHaveBeenCalledWith({
        where: { key: fileKey },
      });
      expect(result).toBeNull();
    });
  });

  describe('deleteByKey', () => {
    it('should delete file attachment by key', async () => {
      const fileKey = 'uploads/test-file.pdf';

      mockTypeOrmRepository.delete.mockResolvedValue({ affected: 1, raw: {} });

      await repository.deleteByKey(fileKey);

      expect(mockTypeOrmRepository.delete).toHaveBeenCalledWith({
        key: fileKey,
      });
    });

    it('should handle deletion of non-existent file', async () => {
      const fileKey = 'uploads/non-existent.pdf';

      mockTypeOrmRepository.delete.mockResolvedValue({ affected: 0, raw: {} });

      await repository.deleteByKey(fileKey);

      expect(mockTypeOrmRepository.delete).toHaveBeenCalledWith({
        key: fileKey,
      });
    });
  });
});

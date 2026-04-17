import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FileAttachmentRelationalRepository } from '@persistence/repositories/files/file-attachment.relational-repository';
import { FileAttachmentEntity } from '@persistence/entities/files/file-attachment.entity';
import { createMockRepository } from '@test/helpers';

describe('FileAttachmentRelationalRepository', () => {
  let repository: FileAttachmentRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<FileAttachmentEntity> = {
    key: 'uploads/test.pdf',
    fileName: 'test.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    data: Buffer.from('test'),
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<FileAttachmentEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileAttachmentRelationalRepository,
        {
          provide: getRepositoryToken(FileAttachmentEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(FileAttachmentRelationalRepository);
  });

  describe('save', () => {
    it('should create and save attachment', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);

      await repository.save({
        key: 'uploads/test.pdf',
        fileName: 'test.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        data: Buffer.from('test'),
      });

      expect(mockRepo.create).toHaveBeenCalledWith({
        key: 'uploads/test.pdf',
        fileName: 'test.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        data: Buffer.from('test'),
      });
      expect(mockRepo.save).toHaveBeenCalled();
    });
  });

  describe('findByKey', () => {
    it('should return attachment data when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByKey('uploads/test.pdf');
      expect(result).toEqual({
        key: 'uploads/test.pdf',
        fileName: 'test.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        data: Buffer.from('test'),
      });
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      expect(await repository.findByKey('nonexistent')).toBeNull();
    });
  });

  describe('deleteByKey', () => {
    it('should delete by key', async () => {
      await repository.deleteByKey('uploads/test.pdf');
      expect(mockRepo.delete).toHaveBeenCalledWith({ key: 'uploads/test.pdf' });
    });
  });
});

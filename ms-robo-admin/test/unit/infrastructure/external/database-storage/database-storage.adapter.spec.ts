import { ConfigService } from '@nestjs/config';
import { DatabaseStorageAdapter } from '@infrastructure/external/database-storage/database-storage.adapter';
import { FileAttachmentRepository } from '@persistence/repositories/abstracts/file-attachment.repository';

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-1234'),
}));

describe('DatabaseStorageAdapter', () => {
  let adapter: DatabaseStorageAdapter;
  let configService: jest.Mocked<ConfigService>;
  let fileAttachmentRepository: jest.Mocked<FileAttachmentRepository>;

  const mockStorageConfig = {
    databaseMaxFileSize: 10 * 1024 * 1024, // 10MB
  };

  const mockAppConfig = {
    backendDomain: 'https://api.example.com',
  };

  const mockFile: Express.Multer.File = {
    fieldname: 'file',
    originalname: 'test-document.pdf',
    encoding: '7bit',
    mimetype: 'application/pdf',
    buffer: Buffer.from('test content'),
    size: 12,
    destination: '',
    filename: '',
    path: '',
    stream: null as any,
  };

  beforeEach(() => {
    configService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'storage') return mockStorageConfig;
        if (key === 'app') return mockAppConfig;
        return undefined;
      }),
    } as unknown as jest.Mocked<ConfigService>;

    fileAttachmentRepository = {
      save: jest.fn().mockResolvedValue(undefined),
      findByKey: jest.fn(),
      deleteByKey: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<FileAttachmentRepository>;

    adapter = new DatabaseStorageAdapter(
      configService,
      fileAttachmentRepository,
    );
  });

  describe('upload', () => {
    it('should upload file and return result', async () => {
      const result = await adapter.upload(mockFile, 'documents');

      expect(result).toEqual({
        key: 'documents/mock-uuid-1234.pdf',
        fileName: 'test-document.pdf',
        mimeType: 'application/pdf',
        size: 12,
      });
      expect(fileAttachmentRepository.save).toHaveBeenCalledWith({
        key: 'documents/mock-uuid-1234.pdf',
        fileName: 'test-document.pdf',
        mimeType: 'application/pdf',
        size: 12,
        data: mockFile.buffer.toString('base64'),
      });
    });

    it('should throw error when file exceeds max size', async () => {
      const largeFile: Express.Multer.File = {
        ...mockFile,
        size: 20 * 1024 * 1024, // 20MB
      };

      await expect(adapter.upload(largeFile, 'documents')).rejects.toThrow(
        /exceeds maximum allowed size/,
      );
      expect(fileAttachmentRepository.save).not.toHaveBeenCalled();
    });

    it('should handle files without extension', async () => {
      const fileWithoutExt: Express.Multer.File = {
        ...mockFile,
        originalname: 'testfile',
      };

      const result = await adapter.upload(fileWithoutExt, 'uploads');

      expect(result.key).toBe('uploads/mock-uuid-1234');
    });
  });

  describe('getPresignedUrl', () => {
    it('should return API endpoint URL', async () => {
      const result = await adapter.getPresignedUrl('documents/file.pdf');

      expect(result).toBe(
        'https://api.example.com/api/v1/files/documents%2Ffile.pdf',
      );
    });

    it('should ignore expiresIn parameter', async () => {
      const result = await adapter.getPresignedUrl('documents/file.pdf', 7200);

      expect(result).toBe(
        'https://api.example.com/api/v1/files/documents%2Ffile.pdf',
      );
    });
  });

  describe('delete', () => {
    it('should delete file by key', async () => {
      await adapter.delete('documents/file.pdf');

      expect(fileAttachmentRepository.deleteByKey).toHaveBeenCalledWith(
        'documents/file.pdf',
      );
    });

    it('should throw error when delete fails', async () => {
      const error = new Error('Delete failed');
      fileAttachmentRepository.deleteByKey.mockRejectedValue(error);

      await expect(adapter.delete('documents/file.pdf')).rejects.toThrow(
        'Delete failed',
      );
    });
  });
});

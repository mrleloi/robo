import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { FilesController } from '@presentation/http/files/controllers/files.controller';
import { FileAttachmentRepository } from '@persistence/repositories/abstracts/file-attachment.repository';
import { MockFactories, TestBuilder } from '../utils';

describe('FilesController', () => {
  let controller: FilesController;
  let fileAttachmentRepository: ReturnType<
    typeof MockFactories.createFileAttachmentRepository
  >;
  let mockResponse: Response;

  beforeEach(async () => {
    mockResponse = { set: jest.fn() } as unknown as Response;
    fileAttachmentRepository = MockFactories.createFileAttachmentRepository();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [FilesController],
      providers: [
        {
          provide: FileAttachmentRepository,
          useValue: fileAttachmentRepository,
        },
      ],
    }).compile();

    controller = module.get<FilesController>(FilesController);
  });

  describe('downloadFile', () => {
    it('should return a StreamableFile when file is found', async () => {
      const fileKey = 'uploads/test-file.pdf';
      const mockAttachment = TestBuilder.createFileAttachment({ key: fileKey });

      fileAttachmentRepository.findByKey.mockResolvedValue(mockAttachment);

      const result = await controller.downloadFile(fileKey, mockResponse);

      expect(result).toBeInstanceOf(StreamableFile);
      expect(fileAttachmentRepository.findByKey).toHaveBeenCalledWith(fileKey);
      expect(mockResponse.set).toHaveBeenCalledWith({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="test-file.pdf"',
        'Content-Length': Buffer.from('test content').length,
      });
    });

    it('should throw NotFoundException when file is not found', async () => {
      const fileKey = 'uploads/non-existent.pdf';
      fileAttachmentRepository.findByKey.mockResolvedValue(null);

      await expect(
        controller.downloadFile(fileKey, mockResponse),
      ).rejects.toThrow(NotFoundException);
      await expect(
        controller.downloadFile(fileKey, mockResponse),
      ).rejects.toThrow(`File not found: ${fileKey}`);
    });

    it('should handle file names with special characters', async () => {
      const fileKey = 'uploads/special file (1).pdf';
      const mockAttachment = TestBuilder.createFileAttachment({
        key: fileKey,
        fileName: 'special file (1).pdf',
        size: 512,
        data: Buffer.from('content').toString('base64'),
      });

      fileAttachmentRepository.findByKey.mockResolvedValue(mockAttachment);

      const result = await controller.downloadFile(fileKey, mockResponse);

      expect(result).toBeInstanceOf(StreamableFile);
      expect(mockResponse.set).toHaveBeenCalledWith(
        expect.objectContaining({
          'Content-Disposition': `attachment; filename="${encodeURIComponent('special file (1).pdf')}"`,
        }),
      );
    });

    it('should handle different mime types correctly', async () => {
      const fileKey = 'uploads/image.png';
      const mockAttachment = TestBuilder.createFileAttachment({
        key: fileKey,
        fileName: 'image.png',
        mimeType: 'image/png',
        size: 2048,
        data: Buffer.from('image data').toString('base64'),
      });

      fileAttachmentRepository.findByKey.mockResolvedValue(mockAttachment);

      await controller.downloadFile(fileKey, mockResponse);

      expect(mockResponse.set).toHaveBeenCalledWith(
        expect.objectContaining({
          'Content-Type': 'image/png',
        }),
      );
    });
  });
});

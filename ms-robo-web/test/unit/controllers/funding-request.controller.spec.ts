import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { FundingRequestController } from '@presentation/http/funding-request/controllers/funding-request.controller';
import {
  CreateFundingRequestCommand,
  ApproveFundingRequestCommand,
  RejectFundingRequestCommand,
} from '@core/application/funding-request/commands';
import {
  GetFundingRequestQuery,
  GetFundingRequestsQuery,
  GetPendingFundingApprovalsQuery,
} from '@core/application/funding-request/queries';
import { FILE_STORAGE_PORT } from '@shared/constants/injection-tokens';
import { FileStoragePort } from '@core/application/shared/ports/file-storage.port';
import { TEST_IP } from '../utils/test-builder';

describe('FundingRequestController', () => {
  let controller: FundingRequestController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;
  let fileStorage: jest.Mocked<FileStoragePort>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    fileStorage = {
      upload: jest.fn(),
      getPresignedUrl: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<FileStoragePort>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [FundingRequestController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
        { provide: FILE_STORAGE_PORT, useValue: fileStorage },
      ],
    }).compile();

    controller = module.get<FundingRequestController>(FundingRequestController);
  });

  describe('createFundingRequest', () => {
    it('should upload file and create funding request', async () => {
      const dto = {
        accountId: 'ACC-00000001',
        amount: 10000,
        currency: 'SGD',
      };
      const file = {
        buffer: Buffer.from('test'),
        originalname: 'proof.pdf',
        mimetype: 'application/pdf',
        size: 1024,
      } as Express.Multer.File;
      const uploadResult = {
        key: 'funding-requests/user-123/proof.pdf',
        fileName: 'proof.pdf',
        mimeType: 'application/pdf',
        size: 1024,
      };
      const mockResult = {
        id: 'fr-123',
        status: 'pending_approval',
        message: 'Request created',
      };

      fileStorage.upload.mockResolvedValue(uploadResult);
      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.createFundingRequest(request, dto, file);

      expect(fileStorage.upload).toHaveBeenCalledWith(
        file,
        'funding-requests/user-123',
      );
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateFundingRequestCommand),
      );
      expect(result.id).toBe(mockResult.id);
      expect(result.status).toBe(mockResult.status);
    });
  });

  describe('getFundingRequests', () => {
    it('should return paginated funding requests filtered by user', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC' as const,
      };
      const mockResult = {
        items: [{ id: 'fr-1' }, { id: 'fr-2' }],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getFundingRequests(request, query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetFundingRequestsQuery),
      );
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by account and status', async () => {
      const query = {
        accountId: 'ACC-00000001',
        status: 'pending_approval',
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC' as const,
      } as any;

      queryBus.execute.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getFundingRequests(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetFundingRequestsQuery;
      expect(executedQuery.accountId).toBe('ACC-00000001');
      expect(executedQuery.status).toBe('pending_approval');
    });

    it('should filter by date range', async () => {
      const query = {
        fromDate: '2025-01-01',
        toDate: '2025-12-31',
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC' as const,
      };

      queryBus.execute.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getFundingRequests(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetFundingRequestsQuery;
      expect(executedQuery.fromDate).toBeInstanceOf(Date);
      expect(executedQuery.toDate).toBeInstanceOf(Date);
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approval requests', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC' as const,
      };
      const mockResult = {
        items: [{ id: 'fr-pending-1' }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.getPendingApprovals(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPendingFundingApprovalsQuery),
      );
      expect(result.data).toHaveLength(1);
    });
  });

  describe('getFundingRequest', () => {
    it('should return funding request by ID', async () => {
      const requestId = 'fr-123';
      const userId = 'user-123';
      const mockResult = {
        id: requestId,
        accountId: 'ACC-00000001',
        accountName: 'Test Account',
        requesterId: userId,
        requesterName: 'Test User',
        requestDate: new Date(),
        status: 'pending_approval',
        statusDisplayName: 'Pending Approval',
        amount: '10000',
        currency: 'SGD',
        details: {
          attachmentKey: 'funding-requests/user-123/proof.pdf',
          attachmentName: 'proof.pdf',
          attachmentType: 'application/pdf',
          attachmentSize: 1024,
        },
        approverId: null,
        approverName: null,
        approvedAt: null,
        rejectionReason: null,
        processedAt: null,
        expiresAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId } };
      const result = await controller.getFundingRequest(requestId, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetFundingRequestQuery(requestId, userId),
      );
      expect(result.id).toBe(requestId);
      expect(result.attachment).toBeDefined();
    });

    it('should handle request without attachment', async () => {
      const mockResult = {
        id: 'fr-123',
        accountId: 'ACC-00000001',
        accountName: 'Test Account',
        requesterId: 'user-123',
        requesterName: 'Test User',
        requestDate: new Date(),
        status: 'approved',
        statusDisplayName: 'Approved',
        amount: '5000',
        currency: 'SGD',
        details: null,
        approverId: 'approver-1',
        approverName: 'Approver',
        approvedAt: new Date(),
        rejectionReason: null,
        processedAt: null,
        expiresAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getFundingRequest('fr-123', request);

      expect(result.attachment).toBeUndefined();
    });
  });

  describe('getAttachmentUrl', () => {
    it('should return presigned URL for attachment', async () => {
      const requestId = 'fr-123';
      const userId = 'user-123';
      const mockRequest = {
        id: requestId,
        details: {
          attachmentKey: 'funding-requests/user-123/proof.pdf',
        },
      };
      const presignedUrl = 'https://storage.example.com/signed-url';

      queryBus.execute.mockResolvedValue(mockRequest);
      fileStorage.getPresignedUrl.mockResolvedValue(presignedUrl);

      const request = { user: { id: userId } };
      const result = await controller.getAttachmentUrl(requestId, request);

      expect(fileStorage.getPresignedUrl).toHaveBeenCalledWith(
        'funding-requests/user-123/proof.pdf',
        3600,
      );
      expect(result.url).toBe(presignedUrl);
      expect(result.expiresIn).toBe(3600);
    });

    it('should throw error when attachment not found', async () => {
      const mockRequest = {
        id: 'fr-123',
        details: null,
      };

      queryBus.execute.mockResolvedValue(mockRequest);

      const request = { user: { id: 'user-123' } };

      await expect(
        controller.getAttachmentUrl('fr-123', request),
      ).rejects.toThrow('Attachment not found');
    });
  });

  describe('approveRequest', () => {
    it('should approve funding request', async () => {
      const requestId = 'fr-123';
      const mockResult = {
        id: requestId,
        previousStatus: 'pending_approval',
        currentStatus: 'approved',
        message: 'Request approved',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'approver-1', username: 'approver' },
        ip: TEST_IP,
      };
      const result = await controller.approveRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new ApproveFundingRequestCommand(
          requestId,
          'approver-1',
          'approver',
          TEST_IP,
        ),
      );
      expect(result.currentStatus).toBe('approved');
    });
  });

  describe('rejectRequest', () => {
    it('should reject funding request with reason', async () => {
      const requestId = 'fr-123';
      const dto = { rejectionReason: 'Invalid proof of transfer' };
      const mockResult = {
        id: requestId,
        previousStatus: 'pending_approval',
        currentStatus: 'rejected',
        message: 'Request rejected',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'approver-1', username: 'approver' },
        ip: TEST_IP,
      };
      const result = await controller.rejectRequest(requestId, dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new RejectFundingRequestCommand(
          requestId,
          'approver-1',
          dto.rejectionReason,
          TEST_IP,
        ),
      );
      expect(result.currentStatus).toBe('rejected');
    });
  });
});

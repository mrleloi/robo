import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { setupControllerTest } from '@test/helpers';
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
import type { FileStoragePort } from '@core/application/shared/ports/file-storage.port';
import { FILE_STORAGE_PORT } from '@shared/constants/injection-tokens';
import {
  CreateFundingRequestDto,
  QueryFundingRequestsDto,
  RejectFundingRequestDto,
} from '@presentation/http/funding-request/dto';
import { AccountRequestStatus } from '@persistence/entities/enums';

describe('FundingRequestController', () => {
  let controller: FundingRequestController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;
  let fileStorage: jest.Mocked<FileStoragePort>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
  };

  const mockRequest = {
    user: mockUser,
    ip: '127.0.0.1',
  };

  const mockFundingRequest = {
    id: 'FRQ-00000001',
    accountId: 'ACC-00000001',
    accountName: 'Test Account',
    requesterId: 'USR-00000001',
    requesterName: 'Test User',
    requestDate: new Date(),
    status: 'PENDING',
    statusDisplayName: 'Pending',
    amount: '1000.00',
    currency: 'SGD',
    details: {
      attachmentKey: 'funding-requests/USR-00000001/file.pdf',
      attachmentName: 'proof.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPaginatedResult = {
    items: [mockFundingRequest],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(FundingRequestController, {
      additionalProviders: [
        {
          provide: FILE_STORAGE_PORT,
          useValue: {
            upload: jest.fn(),
            getPresignedUrl: jest.fn(),
          },
        },
      ],
    });
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
    fileStorage = setup.module.get(FILE_STORAGE_PORT);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createFundingRequest', () => {
    it('should create funding request with file upload', async () => {
      const dto: CreateFundingRequestDto = {
        accountId: 'ACC-00000001',
        amount: 1000,
        currency: 'SGD',
      };

      const mockFile = {
        buffer: Buffer.from('test'),
        originalname: 'proof.pdf',
        mimetype: 'application/pdf',
        size: 1024,
      } as Express.Multer.File;

      const uploadResult = {
        key: 'funding-requests/USR-00000001/proof.pdf',
        fileName: 'proof.pdf',
        mimeType: 'application/pdf',
        size: 1024,
      };

      fileStorage.upload.mockResolvedValue(uploadResult);
      commandBus.execute.mockResolvedValue({
        id: 'FRQ-00000001',
        status: 'PENDING',
        message: 'Request created',
      });

      const result = await controller.createFundingRequest(
        mockRequest,
        dto,
        mockFile,
      );

      expect(result.id).toBe('FRQ-00000001');
      expect(fileStorage.upload).toHaveBeenCalled();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateFundingRequestCommand),
      );
    });
  });

  describe('getFundingRequests', () => {
    it('should return paginated funding requests', async () => {
      const query = {} as QueryFundingRequestsDto;

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getFundingRequests(mockRequest, query);

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetFundingRequestsQuery),
      );
    });

    it('should support filtering', async () => {
      const query: QueryFundingRequestsDto = {
        accountId: 'ACC-00000001',
        status: AccountRequestStatus.PENDING_APPROVAL,
        fromDate: '2024-01-01',
        toDate: '2024-12-31',
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getFundingRequests(mockRequest, query);

      expect(queryBus.execute).toHaveBeenCalled();
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approvals', async () => {
      const query = {} as QueryFundingRequestsDto;

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getPendingApprovals(query);

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPendingFundingApprovalsQuery),
      );
    });
  });

  describe('getFundingRequest', () => {
    it('should return funding request by id', async () => {
      queryBus.execute.mockResolvedValue(mockFundingRequest);

      const result = await controller.getFundingRequest(
        'FRQ-00000001',
        mockRequest,
      );

      expect(result.id).toBe('FRQ-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetFundingRequestQuery('FRQ-00000001', mockUser.id),
      );
    });
  });

  describe('getAttachmentUrl', () => {
    it('should return presigned URL for attachment', async () => {
      queryBus.execute.mockResolvedValue(mockFundingRequest);
      fileStorage.getPresignedUrl.mockResolvedValue(
        'https://storage.example.com/proof.pdf?signed=xyz',
      );

      const result = await controller.getAttachmentUrl(
        'FRQ-00000001',
        mockRequest,
      );

      expect(result.url).toBeDefined();
      expect(result.expiresIn).toBe(3600);
      expect(fileStorage.getPresignedUrl).toHaveBeenCalledWith(
        mockFundingRequest.details.attachmentKey,
        3600,
      );
    });

    it('should throw error when attachment not found', async () => {
      queryBus.execute.mockResolvedValue({
        ...mockFundingRequest,
        details: null,
      });

      await expect(
        controller.getAttachmentUrl('FRQ-00000001', mockRequest),
      ).rejects.toThrow('Attachment not found');
    });
  });

  describe('approveRequest', () => {
    it('should approve funding request', async () => {
      const mockResult = {
        id: 'FRQ-00000001',
        previousStatus: 'PENDING',
        currentStatus: 'APPROVED',
        message: 'Request approved',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.approveRequest(
        'FRQ-00000001',
        mockRequest,
      );

      expect(result.currentStatus).toBe('APPROVED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new ApproveFundingRequestCommand(
          'FRQ-00000001',
          mockUser.id,
          mockUser.username,
          mockRequest.ip,
        ),
      );
    });
  });

  describe('rejectRequest', () => {
    it('should reject funding request', async () => {
      const dto: RejectFundingRequestDto = {
        rejectionReason: 'Invalid documentation',
      };

      const mockResult = {
        id: 'FRQ-00000001',
        previousStatus: 'PENDING',
        currentStatus: 'REJECTED',
        message: 'Request rejected',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.rejectRequest(
        'FRQ-00000001',
        dto,
        mockRequest,
      );

      expect(result.currentStatus).toBe('REJECTED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new RejectFundingRequestCommand(
          'FRQ-00000001',
          mockUser.id,
          dto.rejectionReason,
          mockRequest.ip,
        ),
      );
    });
  });
});

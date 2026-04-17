import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { PortfolioRequestController } from '@presentation/http/portfolio-request/controllers/portfolio-request.controller';
import {
  CreateAdminPortfolioRequestCommand,
  ConfirmPortfolioRequestCommand,
  ApprovePortfolioRequestCommand,
  RejectPortfolioRequestCommand,
  CancelPortfolioRequestCommand,
} from '@core/application/portfolio-request/commands';
import {
  GetPortfolioRequestQuery,
  GetPortfolioRequestsQuery,
  GetPendingConfirmationsQuery,
  GetPendingApprovalsQuery,
} from '@core/application/portfolio-request/queries';
import {
  CreateAdminPortfolioRequestDto,
  RejectPortfolioRequestDto,
  CancelPortfolioRequestDto,
  QueryPortfolioRequestsDto,
} from '@presentation/http/portfolio-request/dto';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { setupControllerTest } from '@test/helpers';

describe('PortfolioRequestController', () => {
  let controller: PortfolioRequestController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
  };

  const mockRequest = {
    user: mockUser,
    ip: '127.0.0.1',
  };

  const mockPortfolioRequest = {
    id: 'PRQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    targetUserId: 'USR-00000002',
    portfolioId: 'PTF-00000001',
    suggestedPortfolioId: 'PTF-00000002',
    requestType: AccountRequestType.PORTFOLIO_CHANGE,
    requestDate: new Date(),
    status: AccountRequestStatus.PENDING_APPROVAL,
    reason: 'Risk profile change',
    approverId: null,
    approvedAt: null,
    rejectionReason: null,
    processedAt: null,
    details: {
      requestType: 'portfolio_change',
      initiatedBy: 'admin',
      targetUserId: 'USR-00000002',
      submissionId: 'SUB-00000001',
      currentPortfolioId: 'PTF-00000001',
      currentRiskLevel: 'medium',
      suggestedPortfolioId: 'PTF-00000002',
      suggestedRiskLevel: 'high',
      riskProfile: {
        type: 'aggressive',
        score: 80,
        isOverridden: false,
      },
      reason: 'Risk profile change',
      userConfirmedAt: null,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'testuser',
    createdIp: '127.0.0.1',
  };

  const mockPaginatedResult = {
    data: [mockPortfolioRequest],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(PortfolioRequestController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getMyRequests', () => {
    it('should return paginated requests for user', async () => {
      const query = {} as QueryPortfolioRequestsDto;

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getMyRequests(query, mockRequest);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPortfolioRequestsQuery),
      );
    });

    it('should support filtering', async () => {
      const query: QueryPortfolioRequestsDto = {
        accountId: 'ACC-00000001',
        status: AccountRequestStatus.PENDING_APPROVAL,
        requestType: AccountRequestType.PORTFOLIO_CHANGE,
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getMyRequests(query, mockRequest);

      expect(queryBus.execute).toHaveBeenCalled();
    });
  });

  describe('getPendingConfirmations', () => {
    it('should return pending confirmations', async () => {
      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getPendingConfirmations(
        mockRequest,
        1,
        20,
      );

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPendingConfirmationsQuery),
      );
    });
  });

  describe('confirmRequest', () => {
    it('should confirm request successfully', async () => {
      const mockResult = {
        request: {
          ...mockPortfolioRequest,
          status: AccountRequestStatus.APPROVED,
        },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.confirmRequest(
        'PRQ-00000001',
        mockRequest,
      );

      expect(result).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(ConfirmPortfolioRequestCommand),
      );
    });

    it('should propagate not found errors', async () => {
      commandBus.execute.mockRejectedValue(new Error('Request not found'));

      await expect(
        controller.confirmRequest('PRQ-99999999', mockRequest),
      ).rejects.toThrow('Request not found');
    });
  });

  describe('cancelRequest', () => {
    it('should cancel request successfully', async () => {
      const dto: CancelPortfolioRequestDto = {
        reason: 'User changed mind',
      };

      const mockResult = {
        request: {
          ...mockPortfolioRequest,
          status: AccountRequestStatus.CANCELLED,
        },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.cancelRequest(
        'PRQ-00000001',
        dto,
        mockRequest,
      );

      expect(result).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CancelPortfolioRequestCommand),
      );
    });
  });

  describe('createAdminRequest', () => {
    it('should create admin request successfully', async () => {
      const dto: CreateAdminPortfolioRequestDto = {
        targetUserId: 'USR-00000002',
        portfolioId: 'PTF-00000001',
        suggestedPortfolioId: 'PTF-00000002',
        reason: 'Risk profile change recommended',
      };

      const mockResult = {
        request: mockPortfolioRequest,
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.createAdminRequest(dto, mockRequest);

      expect(result).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateAdminPortfolioRequestCommand),
      );
    });

    it('should propagate validation errors', async () => {
      const dto: CreateAdminPortfolioRequestDto = {
        targetUserId: 'USR-00000002',
        portfolioId: 'PTF-00000001',
        suggestedPortfolioId: 'PTF-00000002',
        reason: 'Change',
      };

      commandBus.execute.mockRejectedValue(new Error('Account not found'));

      await expect(
        controller.createAdminRequest(dto, mockRequest),
      ).rejects.toThrow('Account not found');
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approvals', async () => {
      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getPendingApprovals(1, 20);

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPendingApprovalsQuery(1, 20),
      );
    });
  });

  describe('approveRequest', () => {
    it('should approve request successfully', async () => {
      const mockResult = {
        request: {
          ...mockPortfolioRequest,
          status: AccountRequestStatus.APPROVED,
        },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.approveRequest(
        'PRQ-00000001',
        mockRequest,
      );

      expect(result).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(ApprovePortfolioRequestCommand),
      );
    });
  });

  describe('rejectRequest', () => {
    it('should reject request successfully', async () => {
      const dto: RejectPortfolioRequestDto = {
        reason: 'Insufficient documentation',
      };

      const mockResult = {
        request: {
          ...mockPortfolioRequest,
          status: AccountRequestStatus.REJECTED,
        },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.rejectRequest(
        'PRQ-00000001',
        dto,
        mockRequest,
      );

      expect(result).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(RejectPortfolioRequestCommand),
      );
    });
  });

  describe('getRequest', () => {
    it('should return request by id', async () => {
      queryBus.execute.mockResolvedValue(mockPortfolioRequest);

      const result = await controller.getRequest('PRQ-00000001');

      expect(result).toBeDefined();
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioRequestQuery('PRQ-00000001'),
      );
    });

    it('should propagate not found errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Request not found'));

      await expect(controller.getRequest('PRQ-99999999')).rejects.toThrow(
        'Request not found',
      );
    });
  });

  describe('getAllRequests', () => {
    it('should return all requests with filters', async () => {
      const query = {} as QueryPortfolioRequestsDto;

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getAllRequests(query);

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPortfolioRequestsQuery),
      );
    });

    it('should support date filters', async () => {
      const query: QueryPortfolioRequestsDto = {
        fromDate: '2024-01-01',
        toDate: '2024-12-31',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getAllRequests(query);

      expect(queryBus.execute).toHaveBeenCalled();
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { PortfolioRequestController } from '@presentation/http/portfolio-request/controllers/portfolio-request.controller';
import {
  CreateAdminPortfolioRequestCommand,
  ConfirmPortfolioRequestCommand,
  ApprovePortfolioRequestCommand,
  RejectPortfolioRequestCommand,
  CancelPortfolioRequestCommand,
  ProcessPortfolioRequestCommand,
} from '@core/application/portfolio-request/commands';
import {
  GetPortfolioRequestQuery,
  GetPortfolioRequestsQuery,
  GetPendingConfirmationsQuery,
  GetPendingApprovalsQuery,
} from '@core/application/portfolio-request/queries';
import { TEST_IP } from '../utils/test-builder';

// Mock the DTO's static method
jest.mock('@presentation/http/portfolio-request/dto', () => ({
  PortfolioRequestResponseDto: {
    fromEntity: jest.fn((entity) => ({
      id: entity.id,
      status: entity.status,
      requestType: entity.requestType,
    })),
  },
}));

describe('PortfolioRequestController', () => {
  let controller: PortfolioRequestController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PortfolioRequestController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
      ],
    }).compile();

    controller = module.get<PortfolioRequestController>(
      PortfolioRequestController,
    );
  });

  // ============================================================================
  // User Endpoints
  // ============================================================================

  describe('getMyRequests', () => {
    it('should return paginated requests for current user', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'DESC' as const,
      };
      const mockResult = {
        data: [{ id: 'pr-1', status: 'pending_approval' }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getMyRequests(query, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPortfolioRequestsQuery),
      );
      expect(result.total).toBe(1);
    });

    it('should filter by account and status', async () => {
      const query = {
        accountId: 'ACC-00000001',
        status: 'pending_approval',
        page: 1,
        limit: 10,
      } as any;

      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getMyRequests(query, request);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetPortfolioRequestsQuery;
      expect(executedQuery.accountId).toBe('ACC-00000001');
      expect(executedQuery.status).toBe('pending_approval');
    });
  });

  describe('getPendingConfirmations', () => {
    it('should return pending confirmations for user', async () => {
      const mockResult = {
        data: [{ id: 'pr-1', status: 'pending_user_confirmation' }],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 123 } };
      const result = await controller.getPendingConfirmations(
        request,
        undefined,
        1,
        20,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPendingConfirmationsQuery(123, 1, 20),
      );
      expect(result.total).toBe(1);
    });
  });

  describe('confirmRequest', () => {
    it('should confirm a portfolio request', async () => {
      const requestId = 'pr-123';
      const mockResult = {
        request: { id: requestId, status: 'approved' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.confirmRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new ConfirmPortfolioRequestCommand(
          requestId,
          'user-123',
          'testuser',
          TEST_IP,
        ),
      );
      expect(result).toBeDefined();
    });

    it('should use user id as username fallback', async () => {
      const requestId = 'pr-123';
      const mockResult = {
        request: { id: requestId, status: 'approved' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 123 }, ip: TEST_IP };
      await controller.confirmRequest(requestId, request);

      const executedCommand = commandBus.execute.mock
        .calls[0][0] as ConfirmPortfolioRequestCommand;
      expect(executedCommand.confirmedBy).toBe('123');
    });
  });

  describe('cancelRequest', () => {
    it('should cancel a portfolio request', async () => {
      const requestId = 'pr-123';
      const dto = { reason: 'Changed my mind' };
      const mockResult = {
        request: { id: requestId, status: 'cancelled' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 123, username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.cancelRequest(requestId, dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CancelPortfolioRequestCommand(
          requestId,
          123,
          'Changed my mind',
          'testuser',
          TEST_IP,
        ),
      );
      expect(result).toBeDefined();
    });
  });

  // ============================================================================
  // Trader Endpoints
  // ============================================================================

  describe('createAdminRequest', () => {
    it('should create an admin portfolio request', async () => {
      const dto = {
        targetUserId: 'target-user-1',
        accountId: 'ACC-00000001',
        portfolioId: 'ptf-current',
        suggestedPortfolioId: 'ptf-suggested',
        reason: 'Better portfolio match',
        answers: [{ questionId: 'q1', answer: 'A' }],
      };
      const mockResult = {
        request: { id: 'pr-123', status: 'pending_user_confirmation' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'trader-1', username: 'trader' },
        ip: TEST_IP,
      };
      const result = await controller.createAdminRequest(dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateAdminPortfolioRequestCommand),
      );
      expect(result).toBeDefined();
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approval requests', async () => {
      const mockResult = {
        data: [{ id: 'pr-1', status: 'pending_approval' }],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.getPendingApprovals(1, 20);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPendingApprovalsQuery(1, 20),
      );
      expect(result.total).toBe(1);
    });
  });

  describe('approveRequest', () => {
    it('should approve a portfolio request', async () => {
      const requestId = 'pr-123';
      const mockResult = {
        request: { id: requestId, status: 'approved' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'approver-1', username: 'approver' },
        ip: TEST_IP,
      };
      const result = await controller.approveRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new ApprovePortfolioRequestCommand(
          requestId,
          'approver-1',
          'approver',
          TEST_IP,
        ),
      );
      expect(result).toBeDefined();
    });
  });

  describe('rejectRequest', () => {
    it('should reject a portfolio request with reason', async () => {
      const requestId = 'pr-123';
      const dto = { reason: 'Portfolio mismatch' };
      const mockResult = {
        request: { id: requestId, status: 'rejected' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'approver-1', username: 'approver' },
        ip: TEST_IP,
      };
      const result = await controller.rejectRequest(requestId, dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new RejectPortfolioRequestCommand(
          requestId,
          'approver-1',
          'Portfolio mismatch',
          'approver',
          TEST_IP,
        ),
      );
      expect(result).toBeDefined();
    });
  });

  describe('processRequest', () => {
    it('should process an approved request', async () => {
      const requestId = 'pr-123';
      const mockResult = {
        request: { id: requestId, status: 'completed' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'processor-1', username: 'processor' },
        ip: TEST_IP,
      };
      const result = await controller.processRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new ProcessPortfolioRequestCommand(requestId, 'processor', TEST_IP),
      );
      expect(result).toBeDefined();
    });
  });

  // ============================================================================
  // Common Endpoints
  // ============================================================================

  describe('getRequest', () => {
    it('should return portfolio request by ID', async () => {
      const requestId = 'pr-123';
      const mockResult = {
        id: requestId,
        status: 'pending_approval',
        requestType: 'portfolio_change',
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.getRequest(requestId);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioRequestQuery(requestId),
      );
      expect(result).toBeDefined();
    });
  });

  describe('getAllRequests', () => {
    it('should return all requests with filters', async () => {
      const query = {
        accountId: 'ACC-00000001',
        requesterId: 123,
        targetUserId: 456,
        requestType: 'portfolio_change',
        status: 'pending_approval',
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'DESC' as const,
      } as any;
      const mockResult = {
        data: [{ id: 'pr-1', status: 'pending_approval' }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.getAllRequests(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPortfolioRequestsQuery),
      );
      expect(result.total).toBe(1);
    });

    it('should filter by date range', async () => {
      const query = {
        fromDate: '2025-01-01',
        toDate: '2025-12-31',
        page: 1,
        limit: 10,
      } as any;

      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      await controller.getAllRequests(query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetPortfolioRequestsQuery;
      expect(executedQuery.fromDate).toBeInstanceOf(Date);
      expect(executedQuery.toDate).toBeInstanceOf(Date);
    });
  });
});

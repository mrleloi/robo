import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { WithdrawRequestController } from '@presentation/http/withdraw-request/controllers/withdraw-request.controller';
import {
  CreateFundWithdrawalCommand,
  CreateRequestCancellationCommand,
  CreateInvestmentRedemptionCommand,
  SubmitWithdrawRequestCommand,
  ApproveWithdrawRequestCommand,
  RejectWithdrawRequestCommand,
  CancelWithdrawRequestCommand,
  ProcessWithdrawRequestCommand,
} from '@core/application/withdraw-request/commands';
import {
  GetWithdrawRequestQuery,
  GetWithdrawRequestsQuery,
  GetPendingApprovalsQuery,
} from '@core/application/withdraw-request/queries';
import {
  AccountRequestStatus,
  RedemptionType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';
import { TEST_IP } from '../utils/test-builder';

describe('WithdrawRequestController', () => {
  let controller: WithdrawRequestController;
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
      controllers: [WithdrawRequestController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
      ],
    }).compile();

    controller = module.get<WithdrawRequestController>(
      WithdrawRequestController,
    );
  });

  describe('createFundWithdrawal', () => {
    it('should create fund withdrawal request', async () => {
      const dto = {
        accountId: 'acc-123',
        amount: 1000.0,
        currency: 'USD',
        bankAccountNumber: '1234567890',
        bankName: 'Test Bank',
        bankCode: 'TB001',
        beneficiaryName: 'John Doe',
        withdrawalMethod: 'BANK_TRANSFER',
        purpose: 'Personal use',
      } as any;
      const mockResult = {
        id: 'wr-123',
        status: AccountRequestStatus.DRAFT,
        message: 'Request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.createFundWithdrawal(request, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateFundWithdrawalCommand),
      );
      expect(result.id).toBe(mockResult.id);
      expect(result.status).toBe(mockResult.status);
    });
  });

  describe('createRequestCancellation', () => {
    it('should create request cancellation', async () => {
      const dto = {
        accountId: 'acc-123',
        originalRequestId: 'wr-original',
        cancellationReason: 'Changed my mind',
      };
      const mockResult = {
        id: 'wr-cancel-123',
        status: AccountRequestStatus.DRAFT,
        message: 'Cancellation request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.createRequestCancellation(request, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateRequestCancellationCommand),
      );
      expect(result.id).toBe(mockResult.id);
    });
  });

  describe('createInvestmentRedemption', () => {
    it('should create investment redemption request', async () => {
      const dto = {
        accountId: 'acc-123',
        holdingId: 'holding-1',
        instrumentId: 'ins-1',
        instrumentCode: 'AAPL',
        instrumentName: 'Apple Inc.',
        quantity: 10,
        redemptionType: RedemptionType.FULL,
        settlementCurrency: 'USD',
        estimatedValue: 1500.0,
      };
      const mockResult = {
        id: 'wr-redemption-123',
        status: AccountRequestStatus.DRAFT,
        message: 'Redemption request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.createInvestmentRedemption(request, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateInvestmentRedemptionCommand),
      );
      expect(result.id).toBe(mockResult.id);
    });

    it('should handle investment redemption with all optional fields undefined', async () => {
      const dto = {
        accountId: 'acc-123',
        redemptionType: RedemptionType.FULL,
        settlementCurrency: 'USD',
      };
      const mockResult = {
        id: 'wr-redemption-456',
        status: AccountRequestStatus.DRAFT,
        message: 'Redemption request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.createInvestmentRedemption(request, dto);

      const executedCommand = commandBus.execute.mock
        .calls[0][0] as CreateInvestmentRedemptionCommand;
      expect(executedCommand.holdingId).toBeNull();
      expect(executedCommand.instrumentId).toBeNull();
      expect(executedCommand.instrumentCode).toBeNull();
      expect(executedCommand.instrumentName).toBeNull();
      expect(executedCommand.quantity).toBeNull();
      expect(executedCommand.estimatedValue).toBeNull();
      expect(result.id).toBe(mockResult.id);
    });

    it('should convert estimatedValue to Decimal when provided', async () => {
      const dto = {
        accountId: 'acc-123',
        holdingId: 'holding-1',
        instrumentId: 'ins-1',
        instrumentCode: 'AAPL',
        instrumentName: 'Apple Inc.',
        quantity: 10,
        redemptionType: RedemptionType.PARTIAL,
        settlementCurrency: 'USD',
        estimatedValue: 1500.0,
      };
      const mockResult = {
        id: 'wr-redemption-789',
        status: AccountRequestStatus.DRAFT,
        message: 'Redemption request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      await controller.createInvestmentRedemption(request, dto);

      const executedCommand = commandBus.execute.mock
        .calls[0][0] as CreateInvestmentRedemptionCommand;
      expect(executedCommand.holdingId).toBe('holding-1');
      expect(executedCommand.instrumentId).toBe('ins-1');
      expect(executedCommand.instrumentCode).toBe('AAPL');
      expect(executedCommand.instrumentName).toBe('Apple Inc.');
      expect(executedCommand.quantity).toBe(10);
      expect(executedCommand.estimatedValue).toBeDefined();
      expect(executedCommand.estimatedValue!.toNumber()).toBe(1500.0);
    });

    it('should pass null for estimatedValue when not provided', async () => {
      const dto = {
        accountId: 'acc-123',
        holdingId: 'holding-1',
        instrumentId: 'ins-1',
        instrumentCode: 'AAPL',
        instrumentName: 'Apple Inc.',
        quantity: 10,
        redemptionType: RedemptionType.PARTIAL,
        settlementCurrency: 'USD',
      };
      const mockResult = {
        id: 'wr-redemption-101',
        status: AccountRequestStatus.DRAFT,
        message: 'Redemption request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      await controller.createInvestmentRedemption(request, dto);

      const executedCommand = commandBus.execute.mock
        .calls[0][0] as CreateInvestmentRedemptionCommand;
      expect(executedCommand.estimatedValue).toBeNull();
    });
  });

  describe('getWithdrawRequests', () => {
    it('should return paginated withdraw requests', async () => {
      const query = {
        accountId: 'acc-123',
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC' as const,
      };
      const mockResult = {
        data: [{ id: 'wr-1' }, { id: 'wr-2' }],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getWithdrawRequests(request, query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetWithdrawRequestsQuery),
      );
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should pass date filters when fromDate and toDate are provided', async () => {
      const query = {
        accountId: 'acc-123',
        fromDate: '2025-01-01',
        toDate: '2025-12-31',
        page: 1,
        limit: 10,
      };

      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getWithdrawRequests(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetWithdrawRequestsQuery;
      expect(executedQuery.filters.fromDate).toEqual(new Date('2025-01-01'));
      expect(executedQuery.filters.toDate).toEqual(new Date('2025-12-31'));
    });

    it('should pass undefined for date filters when not provided', async () => {
      const query = {
        page: 1,
        limit: 10,
      };

      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getWithdrawRequests(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetWithdrawRequestsQuery;
      expect(executedQuery.filters.fromDate).toBeUndefined();
      expect(executedQuery.filters.toDate).toBeUndefined();
    });

    it('should filter by current user', async () => {
      const userId = 'user-123';
      const query = { page: 1, limit: 10 };

      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: userId } };
      await controller.getWithdrawRequests(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetWithdrawRequestsQuery;
      expect(executedQuery.filters.requesterId).toBe(userId);
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approval requests', async () => {
      const query = { page: 1, limit: 10 };
      const mockResult = {
        data: [{ id: 'wr-pending-1' }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.getPendingApprovals(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPendingApprovalsQuery),
      );
      expect(result.data).toHaveLength(1);
    });
  });

  describe('getWithdrawRequest', () => {
    it('should return withdraw request by ID', async () => {
      const requestId = 'wr-123';
      const userId = 123;
      const mockResult = {
        id: requestId,
        accountId: 'acc-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId } };
      const result = await controller.getWithdrawRequest(requestId, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetWithdrawRequestQuery(requestId, userId),
      );
      expect(result.id).toBe(requestId);
    });
  });

  describe('submitRequest', () => {
    it('should submit request for approval', async () => {
      const requestId = 'wr-123';
      const mockResult = {
        id: requestId,
        previousStatus: AccountRequestStatus.DRAFT,
        currentStatus: AccountRequestStatus.PENDING_APPROVAL,
        message: 'Submitted for approval',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = { user: { username: 'testuser' }, ip: TEST_IP };
      const result = await controller.submitRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new SubmitWithdrawRequestCommand(requestId, 'testuser', TEST_IP),
      );
      expect(result.currentStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
    });
  });

  describe('approveRequest', () => {
    it('should approve withdraw request', async () => {
      const requestId = 'wr-123';
      const dto = { notes: 'Approved as requested' };
      const mockResult = {
        id: requestId,
        previousStatus: AccountRequestStatus.PENDING_APPROVAL,
        currentStatus: AccountRequestStatus.APPROVED,
        message: 'Request approved',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'approver-1', username: 'approver' },
        ip: TEST_IP,
      };
      const result = await controller.approveRequest(requestId, dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(ApproveWithdrawRequestCommand),
      );
      expect(result.currentStatus).toBe(AccountRequestStatus.APPROVED);
    });
  });

  describe('rejectRequest', () => {
    it('should reject withdraw request', async () => {
      const requestId = 'wr-123';
      const dto = { rejectionReason: 'Insufficient documentation' };
      const mockResult = {
        id: requestId,
        previousStatus: AccountRequestStatus.PENDING_APPROVAL,
        currentStatus: AccountRequestStatus.REJECTED,
        message: 'Request rejected',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'approver-1', username: 'approver' },
        ip: TEST_IP,
      };
      const result = await controller.rejectRequest(requestId, dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(RejectWithdrawRequestCommand),
      );
      expect(result.currentStatus).toBe(AccountRequestStatus.REJECTED);
    });
  });

  describe('cancelRequest', () => {
    it('should cancel withdraw request', async () => {
      const requestId = 'wr-123';
      const mockResult = {
        id: requestId,
        previousStatus: AccountRequestStatus.DRAFT,
        currentStatus: AccountRequestStatus.CANCELLED,
        message: 'Request cancelled',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.cancelRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CancelWithdrawRequestCommand),
      );
      expect(result.currentStatus).toBe(AccountRequestStatus.CANCELLED);
    });
  });

  describe('processRequest', () => {
    it('should process approved request', async () => {
      const requestId = 'wr-123';
      const mockResult = {
        id: requestId,
        previousStatus: AccountRequestStatus.APPROVED,
        currentStatus: AccountRequestStatus.PROCESSING,
        message: 'Request processing',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = { user: { username: 'processor' }, ip: TEST_IP };
      const result = await controller.processRequest(requestId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new ProcessWithdrawRequestCommand(requestId, 'processor', TEST_IP),
      );
      expect(result.currentStatus).toBe(AccountRequestStatus.PROCESSING);
    });
  });
});

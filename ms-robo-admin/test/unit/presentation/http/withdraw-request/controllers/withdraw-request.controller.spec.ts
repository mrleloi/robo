import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { WithdrawRequestController } from '@presentation/http/withdraw-request/controllers/withdraw-request.controller';
import { setupControllerTest } from '@test/helpers';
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
  CreateFundWithdrawalDto,
  CreateRequestCancellationDto,
  CreateInvestmentRedemptionDto,
  QueryWithdrawRequestsDto,
  ApproveWithdrawRequestDto,
  RejectWithdrawRequestDto,
} from '@presentation/http/withdraw-request/dto';
import {
  AccountRequestStatus,
  AccountRequestType,
  RedemptionType,
  WithdrawalMethod,
} from '@persistence/entities/enums';

describe('WithdrawRequestController', () => {
  let controller: WithdrawRequestController;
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

  const mockWithdrawRequest = {
    id: 'WRQ-00000001',
    accountId: 'ACC-00000001',
    accountName: 'Test Account',
    requesterId: 'USR-00000001',
    requesterName: 'Test User',
    requestDate: new Date(),
    status: 'PENDING',
    amount: '1000.00',
    currency: 'SGD',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPaginatedResult = {
    data: [mockWithdrawRequest],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(WithdrawRequestController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createFundWithdrawal', () => {
    it('should create fund withdrawal successfully', async () => {
      const dto: CreateFundWithdrawalDto = {
        accountId: 'ACC-00000001',
        amount: 1000,
        currency: 'SGD',
        bankAccountNumber: '1234567890',
        bankName: 'DBS',
        bankCode: 'DBS',
        beneficiaryName: 'Test User',
        withdrawalMethod: WithdrawalMethod.BANK_TRANSFER,
        purpose: 'Personal',
      };

      const mockResult = {
        id: 'WRQ-00000001',
        status: 'PENDING',
        message: 'Request created successfully',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.createFundWithdrawal(mockRequest, dto);

      expect(result.id).toBe('WRQ-00000001');
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateFundWithdrawalCommand),
      );
    });
  });

  describe('createRequestCancellation', () => {
    it('should create request cancellation', async () => {
      const dto: CreateRequestCancellationDto = {
        accountId: 'ACC-00000001',
        originalRequestId: 'WRQ-00000001',
        cancellationReason: 'Changed mind',
      };

      const mockResult = {
        id: 'WRQ-00000002',
        status: 'PENDING',
        message: 'Cancellation request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.createRequestCancellation(
        mockRequest,
        dto,
      );

      expect(result.id).toBe('WRQ-00000002');
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateRequestCancellationCommand),
      );
    });
  });

  describe('createInvestmentRedemption', () => {
    it('should create investment redemption', async () => {
      const dto: CreateInvestmentRedemptionDto = {
        accountId: 'ACC-00000001',
        holdingId: 'HLD-00000001',
        instrumentId: 'INS-00000001',
        instrumentCode: 'TST',
        instrumentName: 'Test Stock',
        quantity: 100,
        redemptionType: RedemptionType.FULL,
        settlementCurrency: 'SGD',
        estimatedValue: 10000,
      };

      const mockResult = {
        id: 'WRQ-00000003',
        status: 'PENDING',
        message: 'Redemption request created',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.createInvestmentRedemption(
        mockRequest,
        dto,
      );

      expect(result.id).toBe('WRQ-00000003');
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateInvestmentRedemptionCommand),
      );
    });
  });

  describe('getWithdrawRequests', () => {
    it('should return paginated withdraw requests', async () => {
      const query: QueryWithdrawRequestsDto = {};

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getWithdrawRequests(mockRequest, query);

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetWithdrawRequestsQuery),
      );
    });

    it('should support filtering', async () => {
      const query: QueryWithdrawRequestsDto = {
        accountId: 'ACC-00000001',
        status: AccountRequestStatus.PENDING_APPROVAL,
        requestType: AccountRequestType.FUND_WITHDRAWAL,
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getWithdrawRequests(mockRequest, query);

      expect(queryBus.execute).toHaveBeenCalled();
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approvals', async () => {
      const query = {} as QueryWithdrawRequestsDto;

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getPendingApprovals(query);

      expect(result.data).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetPendingApprovalsQuery),
      );
    });
  });

  describe('getWithdrawRequest', () => {
    it('should return withdraw request by id', async () => {
      queryBus.execute.mockResolvedValue(mockWithdrawRequest);

      const result = await controller.getWithdrawRequest(
        'WRQ-00000001',
        mockRequest,
      );

      expect(result.id).toBe('WRQ-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetWithdrawRequestQuery),
      );
    });
  });

  describe('submitRequest', () => {
    it('should submit request for approval', async () => {
      const mockResult = {
        id: 'WRQ-00000001',
        previousStatus: 'DRAFT',
        currentStatus: 'PENDING_APPROVAL',
        message: 'Request submitted',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.submitRequest(
        'WRQ-00000001',
        mockRequest,
      );

      expect(result.currentStatus).toBe('PENDING_APPROVAL');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new SubmitWithdrawRequestCommand(
          'WRQ-00000001',
          mockUser.username,
          mockRequest.ip,
        ),
      );
    });
  });

  describe('approveRequest', () => {
    it('should approve withdraw request', async () => {
      const dto: ApproveWithdrawRequestDto = {
        notes: 'Approved',
      };

      const mockResult = {
        id: 'WRQ-00000001',
        previousStatus: 'PENDING_APPROVAL',
        currentStatus: 'APPROVED',
        message: 'Request approved',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.approveRequest(
        'WRQ-00000001',
        dto,
        mockRequest,
      );

      expect(result.currentStatus).toBe('APPROVED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new ApproveWithdrawRequestCommand(
          'WRQ-00000001',
          mockUser.id,
          dto.notes,
          mockUser.username,
          mockRequest.ip,
        ),
      );
    });
  });

  describe('rejectRequest', () => {
    it('should reject withdraw request', async () => {
      const dto: RejectWithdrawRequestDto = {
        rejectionReason: 'Insufficient documentation',
      };

      const mockResult = {
        id: 'WRQ-00000001',
        previousStatus: 'PENDING_APPROVAL',
        currentStatus: 'REJECTED',
        message: 'Request rejected',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.rejectRequest(
        'WRQ-00000001',
        dto,
        mockRequest,
      );

      expect(result.currentStatus).toBe('REJECTED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new RejectWithdrawRequestCommand(
          'WRQ-00000001',
          mockUser.id,
          dto.rejectionReason,
          mockUser.username,
          mockRequest.ip,
        ),
      );
    });
  });

  describe('cancelRequest', () => {
    it('should cancel withdraw request', async () => {
      const mockResult = {
        id: 'WRQ-00000001',
        previousStatus: 'PENDING',
        currentStatus: 'CANCELLED',
        message: 'Request cancelled',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.cancelRequest(
        'WRQ-00000001',
        mockRequest,
      );

      expect(result.currentStatus).toBe('CANCELLED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new CancelWithdrawRequestCommand(
          'WRQ-00000001',
          mockUser.username,
          mockUser.id,
          mockRequest.ip,
        ),
      );
    });
  });

  describe('processRequest', () => {
    it('should process approved request', async () => {
      const mockResult = {
        id: 'WRQ-00000001',
        previousStatus: 'APPROVED',
        currentStatus: 'PROCESSED',
        message: 'Request processed',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.processRequest(
        'WRQ-00000001',
        mockRequest,
      );

      expect(result.currentStatus).toBe('PROCESSED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new ProcessWithdrawRequestCommand(
          'WRQ-00000001',
          mockUser.username,
          mockRequest.ip,
        ),
      );
    });
  });
});

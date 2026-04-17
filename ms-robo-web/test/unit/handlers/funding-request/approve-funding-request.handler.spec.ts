import { ApproveFundingRequestHandler } from '@core/application/funding-request/commands/approve-funding-request/approve-funding-request.handler';
import { ApproveFundingRequestCommand } from '@core/application/funding-request/commands/approve-funding-request/approve-funding-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  FundingRequestNotFoundError,
  FundingRequestNotApprovableError,
} from '@core/domain/funding-request/errors';
import { GenerateAllocationOrdersCommand } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.command';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('ApproveFundingRequestHandler', () => {
  let handler: ApproveFundingRequestHandler;
  let repository: any;
  let notification: any;
  let idGenerator: any;
  let movementRepository: any;
  let accountBalanceService: any;
  let dataSource: any;
  let commandBus: any;
  let queryRunner: any;

  const mockRequest = {
    id: 'fr-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal(5000),
    currency: 'SGD',
    createdAt: new Date('2025-01-10'),
  };

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    notification = {
      notifyRequestApproved: jest.fn(),
    };

    idGenerator = {
      generate: jest.fn(),
    };

    movementRepository = {
      create: jest.fn(),
    };

    accountBalanceService = {
      updateBalance: jest.fn().mockResolvedValue(undefined),
    };

    queryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
    };

    dataSource = {
      createQueryRunner: jest.fn().mockReturnValue(queryRunner),
    };

    commandBus = {
      execute: jest.fn().mockResolvedValue(undefined),
    };

    handler = new ApproveFundingRequestHandler(
      repository,
      notification,
      idGenerator,
      movementRepository,
      accountBalanceService,
      dataSource,
      commandBus,
    );
  });

  /**
   * Helper to set up mocks for a successful approval flow.
   */
  function setupSuccessfulApproval() {
    repository.findById
      .mockResolvedValueOnce(mockRequest)
      .mockResolvedValueOnce({
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      });
    repository.update.mockResolvedValue(undefined);
    idGenerator.generate.mockResolvedValue('MOV-00000001');
    movementRepository.create.mockResolvedValue(undefined);
    notification.notifyRequestApproved.mockResolvedValue(undefined);
  }

  describe('execute', () => {
    it('should approve funding request successfully', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();

      const result = await handler.execute(command);

      expect(result.id).toBe('fr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.COMPLETED);
      expect(result.message).toContain('approved');
    });

    it('should throw error when request not found', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-nonexistent',
        'admin-1',
        'admin-1',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is not pending approval', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
      );

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotApprovableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already completed', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
      );

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotApprovableError,
      );
    });

    it('should throw error when request is rejected', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
      );

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotApprovableError,
      );
    });

    it('should create deposit movement on approval', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();

      await handler.execute(command);

      expect(movementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'MOV-00000001',
          accountId: 'ACC-00000001',
          transCode: 'DEPOSIT',
          transSubCode: 'FUNDING',
          fAmount: mockRequest.amount,
          bAmount: mockRequest.amount,
          fCurrency: 'SGD',
          bCurrency: 'SGD',
        }),
      );
    });

    it('should send notification after approval', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
      );

      const updatedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce(updatedRequest);
      repository.update.mockResolvedValue(undefined);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      movementRepository.create.mockResolvedValue(undefined);
      notification.notifyRequestApproved.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(notification.notifyRequestApproved).toHaveBeenCalledWith(
        updatedRequest,
      );
    });

    it('should update request status twice - to APPROVED then COMPLETED', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();

      await handler.execute(command);

      expect(repository.update).toHaveBeenCalledTimes(2);
      expect(repository.update).toHaveBeenNthCalledWith(
        1,
        'fr-123',
        expect.objectContaining({
          status: AccountRequestStatus.APPROVED,
          approverId: 'admin-1',
        }),
      );
      expect(repository.update).toHaveBeenNthCalledWith(
        2,
        'fr-123',
        expect.objectContaining({
          status: AccountRequestStatus.COMPLETED,
          processedAt: expect.any(Date),
        }),
      );
    });

    it('should delegate balance update to AccountBalanceService on approval', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();

      await handler.execute(command);

      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      // Verify the deposit amount is positive 5000
      const amount = accountBalanceService.updateBalance.mock.calls[0][2];
      expect(new Decimal(amount.toString()).equals(new Decimal(5000))).toBe(
        true,
      );
    });

    it('should commit transaction on success', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();

      await handler.execute(command);

      expect(queryRunner.connect).toHaveBeenCalled();
      expect(queryRunner.startTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
      expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should rollback transaction on balance update failure', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      repository.findById.mockResolvedValueOnce(mockRequest);
      repository.update.mockResolvedValue(undefined);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      movementRepository.create.mockResolvedValue(undefined);
      accountBalanceService.updateBalance.mockRejectedValue(
        new Error('DB connection lost'),
      );

      await expect(handler.execute(command)).rejects.toThrow(
        'DB connection lost',
      );

      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should dispatch GenerateAllocationOrdersCommand after successful approval', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();

      await handler.execute(command);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          depositAmount: expect.any(Decimal),
          currency: 'SGD',
          fundingRequestId: 'fr-123',
        }),
      );
      expect(commandBus.execute.mock.calls[0][0]).toBeInstanceOf(
        GenerateAllocationOrdersCommand,
      );
    });

    it('should still complete approval if order generation fails', async () => {
      const command = new ApproveFundingRequestCommand(
        'fr-123',
        'admin-1',
        'admin-1',
        TEST_IP,
      );

      setupSuccessfulApproval();
      commandBus.execute.mockRejectedValue(
        new Error('FNZ service unavailable'),
      );

      const result = await handler.execute(command);

      expect(result.id).toBe('fr-123');
      expect(result.currentStatus).toBe(AccountRequestStatus.COMPLETED);
      expect(result.message).toContain('approved');
    });
  });
});

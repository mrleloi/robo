import { ProcessWithdrawRequestHandler } from '@core/application/withdraw-request/commands/process-withdraw-request/process-withdraw-request.handler';
import { ProcessWithdrawRequestCommand } from '@core/application/withdraw-request/commands/process-withdraw-request/process-withdraw-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  InvalidStatusTransitionError,
} from '@core/domain/withdraw-request/errors';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('ProcessWithdrawRequestHandler', () => {
  let handler: ProcessWithdrawRequestHandler;
  let repository: any;
  let notification: any;
  let idGenerator: any;
  let movementRepository: any;
  let accountBalanceService: any;
  let dataSource: any;
  let queryRunner: any;

  const mockRequest = {
    id: 'wr-123',
    requesterId: 123,
    status: AccountRequestStatus.APPROVED,
    accountId: 'ACC-00000001',
    amount: new Decimal(5000),
    currency: 'SGD',
    requestType: 'fund_withdrawal',
    createdAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    notification = {
      notifyRequestCompleted: jest.fn(),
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

    handler = new ProcessWithdrawRequestHandler(
      repository,
      notification,
      idGenerator,
      movementRepository,
      accountBalanceService,
      dataSource,
    );
  });

  /**
   * Helper to set up mocks for a successful processing flow.
   */
  function setupSuccessfulProcessing() {
    repository.findById
      .mockResolvedValueOnce(mockRequest)
      .mockResolvedValueOnce({
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      });
    repository.update.mockResolvedValue(undefined);
    idGenerator.generate.mockResolvedValue('MOV-00000001');
    movementRepository.create.mockResolvedValue(undefined);
    notification.notifyRequestCompleted.mockResolvedValue(undefined);
  }

  describe('execute', () => {
    it('should process request successfully', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
        TEST_IP,
      );

      setupSuccessfulProcessing();

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.APPROVED);
      expect(result.currentStatus).toBe(AccountRequestStatus.COMPLETED);
      expect(result.message).toBe(
        'Request processed and completed successfully',
      );
      expect(repository.update).toHaveBeenCalledTimes(2);
    });

    it('should throw error when request not found', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-nonexistent',
        'processor-123',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is not approved', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
      );

      const pendingRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      repository.findById.mockResolvedValue(pendingRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is in draft status', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
      );

      const draftRequest = {
        ...mockRequest,
        status: AccountRequestStatus.DRAFT,
      };

      repository.findById.mockResolvedValue(draftRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is rejected', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
      );

      const rejectedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
      };

      repository.findById.mockResolvedValue(rejectedRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already completed', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
      );

      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      repository.findById.mockResolvedValue(completedRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should update status to processing then completed', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
        TEST_IP,
      );

      setupSuccessfulProcessing();

      await handler.execute(command);

      expect(repository.update).toHaveBeenNthCalledWith(1, 'wr-123', {
        status: AccountRequestStatus.PROCESSING,
        updatedBy: 'processor-123',
        updatedIp: TEST_IP,
      });
      expect(repository.update).toHaveBeenNthCalledWith(2, 'wr-123', {
        status: AccountRequestStatus.COMPLETED,
        processedAt: expect.any(Date),
        updatedBy: 'processor-123',
        updatedIp: TEST_IP,
      });
    });

    it('should handle processing without IP address', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
      );

      setupSuccessfulProcessing();

      await handler.execute(command);

      expect(repository.update).toHaveBeenNthCalledWith(1, 'wr-123', {
        status: AccountRequestStatus.PROCESSING,
        updatedBy: 'processor-123',
        updatedIp: undefined,
      });
    });

    it('should create withdrawal movement on processing', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
        TEST_IP,
      );

      setupSuccessfulProcessing();

      await handler.execute(command);

      expect(movementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'MOV-00000001',
          accountId: 'ACC-00000001',
          transCode: 'WITHDRAWAL',
          transSubCode: 'FUND_WITHDRAWAL',
          fCurrency: 'SGD',
          bCurrency: 'SGD',
        }),
      );
      // Verify amounts are negative (withdrawal)
      const createCall = movementRepository.create.mock.calls[0][0];
      expect(
        new Decimal(createCall.fAmount.toString()).equals(new Decimal(-5000)),
      ).toBe(true);
      expect(
        new Decimal(createCall.bAmount.toString()).equals(new Decimal(-5000)),
      ).toBe(true);
    });

    it('should delegate balance deduction to AccountBalanceService on processing', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
        TEST_IP,
      );

      setupSuccessfulProcessing();

      await handler.execute(command);

      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      // Verify the withdrawal amount is negative (-5000)
      const amount = accountBalanceService.updateBalance.mock.calls[0][2];
      expect(new Decimal(amount.toString()).equals(new Decimal(-5000))).toBe(
        true,
      );
    });

    it('should commit transaction on success', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
        TEST_IP,
      );

      setupSuccessfulProcessing();

      await handler.execute(command);

      expect(queryRunner.connect).toHaveBeenCalled();
      expect(queryRunner.startTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
      expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should rollback transaction on failure', async () => {
      const command = new ProcessWithdrawRequestCommand(
        'wr-123',
        'processor-123',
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
  });
});

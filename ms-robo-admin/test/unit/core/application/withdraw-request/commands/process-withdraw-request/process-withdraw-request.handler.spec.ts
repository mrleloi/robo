import { ProcessWithdrawRequestHandler } from '@core/application/withdraw-request/commands/process-withdraw-request/process-withdraw-request.handler';
import { ProcessWithdrawRequestCommand } from '@core/application/withdraw-request/commands/process-withdraw-request/process-withdraw-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  InvalidStatusTransitionError,
} from '@core/domain/withdraw-request/errors';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('ProcessWithdrawRequestHandler', () => {
  let handler: ProcessWithdrawRequestHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.APPROVED,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    handler = new ProcessWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should process withdraw request successfully', async () => {
      // Arrange
      const command = new ProcessWithdrawRequestCommand(
        'REQ-00000001',
        'admin',
        '192.168.1.1',
      );

      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
        processedAt: new Date(),
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(completedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.APPROVED);
      expect(result.currentStatus).toBe(AccountRequestStatus.COMPLETED);
      expect(result.message).toBe(
        'Request processed and completed successfully',
      );
    });

    it('should throw WithdrawRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const command = new ProcessWithdrawRequestCommand(
        'REQ-99999999',
        'admin',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw InvalidStatusTransitionError when request is not approved', async () => {
      // Arrange
      const draftRequest = {
        ...mockRequest,
        status: AccountRequestStatus.DRAFT,
      };

      const command = new ProcessWithdrawRequestCommand(
        'REQ-00000001',
        'admin',
      );

      repository.findById.mockResolvedValue(draftRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is already completed', async () => {
      // Arrange
      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      const command = new ProcessWithdrawRequestCommand(
        'REQ-00000001',
        'admin',
      );

      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should update status to PROCESSING then COMPLETED', async () => {
      // Arrange
      const command = new ProcessWithdrawRequestCommand(
        'REQ-00000001',
        'processor',
        TEST_IPS.DEFAULT,
      );

      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(completedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledTimes(2);

      // First call: PROCESSING
      expect(repository.update).toHaveBeenNthCalledWith(
        1,
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.PROCESSING,
          updatedBy: 'processor',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );

      // Second call: COMPLETED
      expect(repository.update).toHaveBeenNthCalledWith(
        2,
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.COMPLETED,
          updatedBy: 'processor',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should set processedAt timestamp on completion', async () => {
      // Arrange
      const command = new ProcessWithdrawRequestCommand(
        'REQ-00000001',
        'admin',
      );

      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(completedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      await handler.execute(command);

      // Assert
      const secondUpdateCall = repository.update.mock.calls[1][1];
      expect(secondUpdateCall.processedAt).toBeInstanceOf(Date);
    });

    it('should send notification after processing completes', async () => {
      // Arrange
      const command = new ProcessWithdrawRequestCommand(
        'REQ-00000001',
        'admin',
      );

      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(completedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestCompleted).toHaveBeenCalledWith(
        completedRequest,
      );
    });
  });
});

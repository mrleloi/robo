import { CancelWithdrawRequestHandler } from '@core/application/withdraw-request/commands/cancel-withdraw-request/cancel-withdraw-request.handler';
import { CancelWithdrawRequestCommand } from '@core/application/withdraw-request/commands/cancel-withdraw-request/cancel-withdraw-request.command';
import { CancelWithdrawRequestResult } from '@core/application/withdraw-request/commands/cancel-withdraw-request/cancel-withdraw-request.result';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import { Decimal } from 'decimal.js';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';

describe('CancelWithdrawRequestHandler', () => {
  let handler: CancelWithdrawRequestHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;

  const mockDraftRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestDate: new Date('2024-01-15'),
    status: AccountRequestStatus.DRAFT,
    amount: new Decimal(5000),
    currency: 'SGD',
    details: {},
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  };

  const mockCancelledRequest = {
    ...mockDraftRequest,
    status: AccountRequestStatus.CANCELLED,
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    handler = new CancelWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should cancel DRAFT request successfully', async () => {
      // Arrange
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
        '192.168.1.1',
      );

      repository.findById
        .mockResolvedValueOnce(mockDraftRequest as any)
        .mockResolvedValueOnce(mockCancelledRequest as any);
      repository.update.mockResolvedValue(mockCancelledRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(CancelWithdrawRequestResult);
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.DRAFT);
      expect(result.currentStatus).toBe(AccountRequestStatus.CANCELLED);
      expect(result.message).toContain('successfully');
    });

    it('should cancel PENDING_APPROVAL request successfully', async () => {
      // Arrange
      const pendingRequest = {
        ...mockDraftRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
      );

      repository.findById
        .mockResolvedValueOnce(pendingRequest as any)
        .mockResolvedValueOnce(mockCancelledRequest as any);
      repository.update.mockResolvedValue(mockCancelledRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.CANCELLED);
    });

    it('should update request with cancellation info', async () => {
      // Arrange
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
        '192.168.1.100',
      );

      repository.findById
        .mockResolvedValueOnce(mockDraftRequest as any)
        .mockResolvedValueOnce(mockCancelledRequest as any);
      repository.update.mockResolvedValue(mockCancelledRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.CANCELLED,
          updatedBy: 'testuser',
          updatedIp: '192.168.1.100',
        }),
      );
    });

    it('should send cancellation notification', async () => {
      // Arrange
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
      );

      repository.findById
        .mockResolvedValueOnce(mockDraftRequest as any)
        .mockResolvedValueOnce(mockCancelledRequest as any);
      repository.update.mockResolvedValue(mockCancelledRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestCancelled).toHaveBeenCalledWith(
        mockCancelledRequest,
      );
    });

    it('should throw WithdrawRequestNotFoundError when request not found', async () => {
      // Arrange
      const command = new CancelWithdrawRequestCommand(
        'REQ-NONEXISTENT',
        'testuser',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedCancellationError when user is not the requester', async () => {
      // Arrange
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'adminuser',
        'USR-00000002', // Different user
      );

      repository.findById.mockResolvedValue(mockDraftRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UnauthorizedCancellationError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw RequestNotCancellableError when request is APPROVED', async () => {
      // Arrange
      const approvedRequest = {
        ...mockDraftRequest,
        status: AccountRequestStatus.APPROVED,
      };
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is COMPLETED', async () => {
      // Arrange
      const completedRequest = {
        ...mockDraftRequest,
        status: AccountRequestStatus.COMPLETED,
      };
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is PROCESSING', async () => {
      // Arrange
      const processingRequest = {
        ...mockDraftRequest,
        status: AccountRequestStatus.PROCESSING,
      };
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(processingRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is already CANCELLED', async () => {
      // Arrange
      const cancelledRequest = {
        ...mockDraftRequest,
        status: AccountRequestStatus.CANCELLED,
      };
      const command = new CancelWithdrawRequestCommand(
        'REQ-00000001',
        'testuser',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(cancelledRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });
  });
});

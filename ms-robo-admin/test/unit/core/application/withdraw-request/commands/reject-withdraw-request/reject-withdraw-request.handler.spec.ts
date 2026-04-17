import { RejectWithdrawRequestHandler } from '@core/application/withdraw-request/commands/reject-withdraw-request/reject-withdraw-request.handler';
import { RejectWithdrawRequestCommand } from '@core/application/withdraw-request/commands/reject-withdraw-request/reject-withdraw-request.command';
import { RejectWithdrawRequestResult } from '@core/application/withdraw-request/commands/reject-withdraw-request/reject-withdraw-request.result';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { InvalidStatusTransitionError } from '@core/domain/withdraw-request/errors';
import { Decimal } from 'decimal.js';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';

describe('RejectWithdrawRequestHandler', () => {
  let handler: RejectWithdrawRequestHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;

  const mockPendingRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestDate: new Date('2024-01-15'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal(5000),
    currency: 'SGD',
    details: {},
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  };

  const mockRejectedRequest = {
    ...mockPendingRequest,
    status: AccountRequestStatus.REJECTED,
    approverId: 'USR-00000002',
    approvedAt: new Date(),
    rejectionReason: 'Insufficient documentation',
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    handler = new RejectWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should reject request successfully', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Insufficient documentation',
        'adminuser',
        '192.168.1.1',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(RejectWithdrawRequestResult);
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.REJECTED);
    });

    it('should update request with rejection info', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Insufficient documentation',
        'adminuser',
        '192.168.1.100',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.REJECTED,
          approverId: 'USR-00000002',
          rejectionReason: 'Insufficient documentation',
          updatedBy: 'adminuser',
          updatedIp: '192.168.1.100',
        }),
      );
    });

    it('should send rejection notification with reason', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Insufficient documentation',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestRejected).toHaveBeenCalledWith(
        mockRejectedRequest,
        'Insufficient documentation',
      );
    });

    it('should use approverId as updatedBy when rejectedBy not provided', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Invalid request',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          updatedBy: 'USR-00000002',
        }),
      );
    });

    it('should throw WithdrawRequestNotFoundError when request not found', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-NONEXISTENT',
        'USR-00000002',
        'Some reason',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
      expect(notification.notifyRequestRejected).not.toHaveBeenCalled();
    });

    it('should throw InvalidStatusTransitionError when request is already REJECTED', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Some reason',
      );

      const alreadyRejectedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.REJECTED,
      };
      repository.findById.mockResolvedValue(alreadyRejectedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is COMPLETED', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Some reason',
      );

      const completedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.COMPLETED,
      };
      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is APPROVED', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Some reason',
      );

      const approvedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.APPROVED,
      };
      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is in DRAFT', async () => {
      // Arrange
      const command = new RejectWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Some reason',
      );

      const draftRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.DRAFT,
      };
      repository.findById.mockResolvedValue(draftRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });
  });
});

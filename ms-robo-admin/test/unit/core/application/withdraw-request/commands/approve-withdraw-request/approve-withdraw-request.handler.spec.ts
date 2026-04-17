import { ApproveWithdrawRequestHandler } from '@core/application/withdraw-request/commands/approve-withdraw-request/approve-withdraw-request.handler';
import { ApproveWithdrawRequestCommand } from '@core/application/withdraw-request/commands/approve-withdraw-request/approve-withdraw-request.command';
import { ApproveWithdrawRequestResult } from '@core/application/withdraw-request/commands/approve-withdraw-request/approve-withdraw-request.result';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { InvalidStatusTransitionError } from '@core/domain/withdraw-request/errors';
import { Decimal } from 'decimal.js';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';

describe('ApproveWithdrawRequestHandler', () => {
  let handler: ApproveWithdrawRequestHandler;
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

  const mockApprovedRequest = {
    ...mockPendingRequest,
    status: AccountRequestStatus.APPROVED,
    approverId: 'USR-00000002',
    approvedAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    handler = new ApproveWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should approve request successfully', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        undefined,
        'adminuser',
        '192.168.1.1',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockApprovedRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(ApproveWithdrawRequestResult);
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.APPROVED);
      expect(result.message).toContain('successfully');
    });

    it('should update request with approval info', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        undefined,
        'adminuser',
        '192.168.1.100',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockApprovedRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.APPROVED,
          approverId: 'USR-00000002',
          updatedBy: 'adminuser',
          updatedIp: '192.168.1.100',
        }),
      );
    });

    it('should set approvedAt timestamp', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockApprovedRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      const beforeExecution = new Date();

      // Act
      await handler.execute(command);

      const afterExecution = new Date();

      // Assert
      const updateCall = repository.update.mock.calls[0][1];
      expect(updateCall.approvedAt).toBeDefined();
      expect(updateCall.approvedAt!.getTime()).toBeGreaterThanOrEqual(
        beforeExecution.getTime() - 1000,
      );
      expect(updateCall.approvedAt!.getTime()).toBeLessThanOrEqual(
        afterExecution.getTime() + 1000,
      );
    });

    it('should send approval notification', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockApprovedRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestApproved).toHaveBeenCalledWith(
        mockApprovedRequest,
      );
    });

    it('should use approverId as updatedBy when approvedBy not provided', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockApprovedRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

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
      const command = new ApproveWithdrawRequestCommand(
        'REQ-NONEXISTENT',
        'USR-00000002',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
      expect(notification.notifyRequestApproved).not.toHaveBeenCalled();
    });

    it('should throw InvalidStatusTransitionError when request is already APPROVED', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
      );

      const alreadyApprovedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.APPROVED,
      };
      repository.findById.mockResolvedValue(alreadyApprovedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw InvalidStatusTransitionError when request is COMPLETED', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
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

    it('should throw InvalidStatusTransitionError when request is REJECTED', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
      );

      const rejectedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.REJECTED,
      };
      repository.findById.mockResolvedValue(rejectedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is CANCELLED', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
      );

      const cancelledRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.CANCELLED,
      };
      repository.findById.mockResolvedValue(cancelledRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is in DRAFT', async () => {
      // Arrange
      const command = new ApproveWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000002',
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

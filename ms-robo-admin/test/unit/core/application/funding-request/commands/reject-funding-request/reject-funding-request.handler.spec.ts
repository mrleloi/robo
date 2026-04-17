import { RejectFundingRequestHandler } from '@core/application/funding-request/commands/reject-funding-request/reject-funding-request.handler';
import { RejectFundingRequestCommand } from '@core/application/funding-request/commands/reject-funding-request/reject-funding-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  FundingRequestNotFoundError,
  FundingRequestNotRejectableError,
} from '@core/domain/funding-request/errors';
import { Decimal } from 'decimal.js';
import {
  createMockFundingRequestRepository,
  createMockFundingNotificationPort,
} from '@test/helpers';

describe('RejectFundingRequestHandler', () => {
  let handler: RejectFundingRequestHandler;
  let repository: ReturnType<typeof createMockFundingRequestRepository>;
  let notification: ReturnType<typeof createMockFundingNotificationPort>;

  const mockPendingRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestDate: new Date('2024-01-15'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestType: AccountRequestType.FUND_DEPOSIT,
    amount: new Decimal(10000),
    currency: 'SGD',
    details: {
      attachmentKey: 'funding-requests/USR-00000001/proof.pdf',
      attachmentName: 'proof.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    createdAt: new Date('2024-01-15'),
  };

  const mockRejectedRequest = {
    ...mockPendingRequest,
    status: AccountRequestStatus.REJECTED,
    rejectionReason: 'Invalid proof of transfer',
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockFundingRequestRepository();
    notification = createMockFundingNotificationPort();

    handler = new RejectFundingRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should reject request successfully with reason', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Invalid proof of transfer',
        '192.168.1.1',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.REJECTED);
      expect(result.message).toContain('rejected');
    });

    it('should transition status from PENDING_APPROVAL to REJECTED', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Document is not readable',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.REJECTED,
        }),
      );
    });

    it('should store rejection reason', async () => {
      // Arrange
      const rejectionReason = 'Proof of transfer does not match the amount';
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        rejectionReason,
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          rejectionReason: rejectionReason,
        }),
      );
    });

    it('should call notification.notifyRequestRejected with updated request and reason', async () => {
      // Arrange
      const rejectionReason = 'Invalid document';
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        rejectionReason,
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestRejected).toHaveBeenCalledWith(
        mockRejectedRequest,
        rejectionReason,
      );
    });

    it('should throw FundingRequestNotFoundError when request not found', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-NONEXISTENT',
        'adminuser',
        'Invalid proof',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
      expect(notification.notifyRequestRejected).not.toHaveBeenCalled();
    });

    it('should throw FundingRequestNotRejectableError when status is APPROVED', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Invalid proof',
      );

      const approvedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.APPROVED,
      };
      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotRejectableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw FundingRequestNotRejectableError when status is COMPLETED', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Invalid proof',
      );

      const completedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.COMPLETED,
      };
      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotRejectableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw FundingRequestNotRejectableError when status is already REJECTED', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Another rejection reason',
      );

      const alreadyRejectedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.REJECTED,
      };
      repository.findById.mockResolvedValue(alreadyRejectedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotRejectableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should pass rejectedBy to repository update', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Invalid proof',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          updatedBy: 'adminuser',
        }),
      );
    });

    it('should pass rejectedIp to repository update when provided', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Invalid proof',
        '10.0.0.50',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          updatedIp: '10.0.0.50',
        }),
      );
    });

    it('should handle rejection without IP address', async () => {
      // Arrange
      const command = new RejectFundingRequestCommand(
        'REQ-00000001',
        'adminuser',
        'Invalid proof',
        // No IP provided
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockRejectedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.currentStatus).toBe(AccountRequestStatus.REJECTED);
    });
  });
});

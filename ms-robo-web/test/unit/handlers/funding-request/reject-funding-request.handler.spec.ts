import { RejectFundingRequestHandler } from '@core/application/funding-request/commands/reject-funding-request/reject-funding-request.handler';
import { RejectFundingRequestCommand } from '@core/application/funding-request/commands/reject-funding-request/reject-funding-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  FundingRequestNotFoundError,
  FundingRequestNotRejectableError,
} from '@core/domain/funding-request/errors';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('RejectFundingRequestHandler', () => {
  let handler: RejectFundingRequestHandler;
  let repository: any;
  let notification: any;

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
      notifyRequestRejected: jest.fn(),
    };

    handler = new RejectFundingRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should reject funding request successfully', async () => {
      // Command args: requestId, rejectedBy, rejectionReason, rejectedIp
      const command = new RejectFundingRequestCommand(
        'fr-123',
        'admin-1',
        'Invalid proof of deposit',
        TEST_IP,
      );

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.REJECTED,
          rejectionReason: 'Invalid proof of deposit',
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestRejected.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('fr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.REJECTED);
      expect(result.message).toContain('rejected');
    });

    it('should throw error when request not found', async () => {
      const command = new RejectFundingRequestCommand(
        'fr-nonexistent',
        'admin-1',
        'Invalid proof',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is not pending approval', async () => {
      const command = new RejectFundingRequestCommand(
        'fr-123',
        'admin-1',
        'Invalid proof',
      );

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotRejectableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already rejected', async () => {
      const command = new RejectFundingRequestCommand(
        'fr-123',
        'admin-1',
        'Already invalid',
      );

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotRejectableError,
      );
    });

    it('should throw error when request is completed', async () => {
      const command = new RejectFundingRequestCommand(
        'fr-123',
        'admin-1',
        'Too late',
      );

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotRejectableError,
      );
    });

    it('should update request with rejection reason', async () => {
      const command = new RejectFundingRequestCommand(
        'fr-123',
        'admin-1',
        'Document is blurry and unreadable',
        TEST_IP,
      );

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.REJECTED,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestRejected.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.update).toHaveBeenCalledWith(
        'fr-123',
        expect.objectContaining({
          status: AccountRequestStatus.REJECTED,
          rejectionReason: 'Document is blurry and unreadable',
          updatedBy: 'admin-1',
          updatedIp: TEST_IP,
        }),
      );
    });

    it('should send notification with rejection reason', async () => {
      const command = new RejectFundingRequestCommand(
        'fr-123',
        'admin-1',
        'Invalid attachment',
      );

      const updatedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce(updatedRequest);
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestRejected.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(notification.notifyRequestRejected).toHaveBeenCalledWith(
        updatedRequest,
        'Invalid attachment',
      );
    });
  });
});

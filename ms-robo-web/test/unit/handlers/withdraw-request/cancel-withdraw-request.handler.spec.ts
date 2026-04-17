import { CancelWithdrawRequestHandler } from '@core/application/withdraw-request/commands/cancel-withdraw-request/cancel-withdraw-request.handler';
import { CancelWithdrawRequestCommand } from '@core/application/withdraw-request/commands/cancel-withdraw-request/cancel-withdraw-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import { TEST_IP } from '../../utils/test-builder';

describe('CancelWithdrawRequestHandler', () => {
  let handler: CancelWithdrawRequestHandler;
  let repository: any;
  let notification: any;

  const mockRequest = {
    id: 'wr-123',
    requesterId: '123',
    status: AccountRequestStatus.PENDING_APPROVAL,
    accountId: 'ACC-00000001',
    amount: 5000,
    createdAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    notification = {
      notifyRequestCancelled: jest.fn(),
    };

    handler = new CancelWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should cancel request successfully when user is requester', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-123',
        'user-123',
        '123',
        TEST_IP,
      );

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.CANCELLED,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestCancelled.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.CANCELLED);
      expect(result.message).toBe('Request cancelled successfully');
      expect(repository.update).toHaveBeenCalledWith('wr-123', {
        status: AccountRequestStatus.CANCELLED,
        updatedBy: 'user-123',
        updatedIp: TEST_IP,
      });
      expect(notification.notifyRequestCancelled).toHaveBeenCalled();
    });

    it('should throw error when request not found', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-nonexistent',
        'user-123',
        '123',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when user is not the requester', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-123',
        'user-456',
        '456',
      );

      repository.findById.mockResolvedValue(mockRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        UnauthorizedCancellationError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already approved', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-123',
        'user-123',
        '123',
      );

      const approvedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      repository.findById.mockResolvedValue(approvedRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already cancelled', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-123',
        'user-123',
        '123',
      );

      const cancelledRequest = {
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      };

      repository.findById.mockResolvedValue(cancelledRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is processed', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-123',
        'user-123',
        '123',
      );

      const processedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      repository.findById.mockResolvedValue(processedRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should cancel pending_approval request', async () => {
      const command = new CancelWithdrawRequestCommand(
        'wr-123',
        'user-123',
        '123',
      );

      const pendingRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      repository.findById
        .mockResolvedValueOnce(pendingRequest)
        .mockResolvedValueOnce({
          ...pendingRequest,
          status: AccountRequestStatus.CANCELLED,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestCancelled.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.CANCELLED);
    });
  });
});

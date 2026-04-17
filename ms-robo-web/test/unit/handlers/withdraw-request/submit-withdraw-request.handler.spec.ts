import { SubmitWithdrawRequestHandler } from '@core/application/withdraw-request/commands/submit-withdraw-request/submit-withdraw-request.handler';
import { SubmitWithdrawRequestCommand } from '@core/application/withdraw-request/commands/submit-withdraw-request/submit-withdraw-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  InvalidStatusTransitionError,
} from '@core/domain/withdraw-request/errors';
import { TEST_IP } from '../../utils/test-builder';

describe('SubmitWithdrawRequestHandler', () => {
  let handler: SubmitWithdrawRequestHandler;
  let repository: any;
  let notification: any;

  const mockRequest = {
    id: 'wr-123',
    requesterId: 123,
    status: AccountRequestStatus.DRAFT,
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
      notifyRequestSubmitted: jest.fn(),
    };

    handler = new SubmitWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should submit request successfully', async () => {
      const command = new SubmitWithdrawRequestCommand(
        'wr-123',
        'user-123',
        TEST_IP,
      );

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.PENDING_APPROVAL,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestSubmitted.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.DRAFT);
      expect(result.currentStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.message).toBe('Request submitted for approval');
      expect(repository.update).toHaveBeenCalledWith('wr-123', {
        status: AccountRequestStatus.PENDING_APPROVAL,
        updatedBy: 'user-123',
        updatedIp: TEST_IP,
      });
      expect(notification.notifyRequestSubmitted).toHaveBeenCalled();
    });

    it('should throw error when request not found', async () => {
      const command = new SubmitWithdrawRequestCommand(
        'wr-nonexistent',
        'user-123',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already pending approval', async () => {
      const command = new SubmitWithdrawRequestCommand('wr-123', 'user-123');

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

    it('should throw error when request is already approved', async () => {
      const command = new SubmitWithdrawRequestCommand('wr-123', 'user-123');

      const approvedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      repository.findById.mockResolvedValue(approvedRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is cancelled', async () => {
      const command = new SubmitWithdrawRequestCommand('wr-123', 'user-123');

      const cancelledRequest = {
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      };

      repository.findById.mockResolvedValue(cancelledRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is in pending_user_confirmation status', async () => {
      const command = new SubmitWithdrawRequestCommand('wr-123', 'user-123');

      const pendingConfirmRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      };

      repository.findById.mockResolvedValue(pendingConfirmRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should handle submission without IP address', async () => {
      const command = new SubmitWithdrawRequestCommand('wr-123', 'user-123');

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.PENDING_APPROVAL,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestSubmitted.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.update).toHaveBeenCalledWith('wr-123', {
        status: AccountRequestStatus.PENDING_APPROVAL,
        updatedBy: 'user-123',
        updatedIp: undefined,
      });
    });
  });
});

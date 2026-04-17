import { RejectWithdrawRequestHandler } from '@core/application/withdraw-request/commands/reject-withdraw-request/reject-withdraw-request.handler';
import { RejectWithdrawRequestCommand } from '@core/application/withdraw-request/commands/reject-withdraw-request/reject-withdraw-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  InvalidStatusTransitionError,
} from '@core/domain/withdraw-request/errors';
import { TEST_IP } from '../../utils/test-builder';

describe('RejectWithdrawRequestHandler', () => {
  let handler: RejectWithdrawRequestHandler;
  let repository: any;
  let notification: any;

  const mockRequest = {
    id: 'wr-123',
    requesterId: 123,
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
      notifyRequestRejected: jest.fn(),
    };

    handler = new RejectWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should reject request successfully', async () => {
      const command = new RejectWithdrawRequestCommand(
        'wr-123',
        'approver-123',
        'Insufficient documentation',
        'approver-123',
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

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.REJECTED);
      expect(result.message).toBe('Request rejected');
      expect(repository.update).toHaveBeenCalledWith('wr-123', {
        status: AccountRequestStatus.REJECTED,
        approverId: 'approver-123',
        approvedAt: expect.any(Date),
        rejectionReason: 'Insufficient documentation',
        updatedBy: 'approver-123',
        updatedIp: TEST_IP,
      });
      expect(notification.notifyRequestRejected).toHaveBeenCalledWith(
        expect.anything(),
        'Insufficient documentation',
      );
    });

    it('should throw error when request not found', async () => {
      const command = new RejectWithdrawRequestCommand(
        'wr-nonexistent',
        'approver-123',
        'Reason',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw error when request is already approved', async () => {
      const command = new RejectWithdrawRequestCommand(
        'wr-123',
        'approver-123',
        'Reason',
      );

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

    it('should throw error when request is already cancelled', async () => {
      const command = new RejectWithdrawRequestCommand(
        'wr-123',
        'approver-123',
        'Reason',
      );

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

    it('should throw error when request is already rejected', async () => {
      const command = new RejectWithdrawRequestCommand(
        'wr-123',
        'approver-123',
        'Reason',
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

    it('should use approverId as updatedBy when rejectedBy not provided', async () => {
      const command = new RejectWithdrawRequestCommand(
        'wr-123',
        'approver-123',
        'Not meeting requirements',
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
        'wr-123',
        expect.objectContaining({
          updatedBy: 'approver-123',
        }),
      );
    });
  });
});

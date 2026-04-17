import { ApproveWithdrawRequestHandler } from '@core/application/withdraw-request/commands/approve-withdraw-request/approve-withdraw-request.handler';
import { ApproveWithdrawRequestCommand } from '@core/application/withdraw-request/commands/approve-withdraw-request/approve-withdraw-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WithdrawRequestNotFoundError,
  InvalidStatusTransitionError,
} from '@core/domain/withdraw-request/errors';
import { TEST_IP } from '../../utils/test-builder';

describe('ApproveWithdrawRequestHandler', () => {
  let handler: ApproveWithdrawRequestHandler;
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
      notifyRequestApproved: jest.fn(),
    };

    handler = new ApproveWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should approve request successfully', async () => {
      const command = new ApproveWithdrawRequestCommand(
        'wr-123',
        'approver-123',
        'Approved after review',
        'approver-123',
        TEST_IP,
      );

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.APPROVED,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestApproved.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-123');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.APPROVED);
      expect(result.message).toBe('Request approved successfully');
      expect(repository.update).toHaveBeenCalledWith('wr-123', {
        status: AccountRequestStatus.APPROVED,
        approverId: 'approver-123',
        approvedAt: expect.any(Date),
        updatedBy: 'approver-123',
        updatedIp: TEST_IP,
      });
      expect(notification.notifyRequestApproved).toHaveBeenCalled();
    });

    it('should throw error when request not found', async () => {
      const command = new ApproveWithdrawRequestCommand(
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
      const command = new ApproveWithdrawRequestCommand(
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

    it('should throw error when request is already rejected', async () => {
      const command = new ApproveWithdrawRequestCommand(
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

    it('should throw error when request is cancelled', async () => {
      const command = new ApproveWithdrawRequestCommand(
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

    it('should use approverId as updatedBy when approvedBy not provided', async () => {
      const command = new ApproveWithdrawRequestCommand(
        'wr-123',
        'approver-456',
        'Approved',
      );

      repository.findById
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: AccountRequestStatus.APPROVED,
        });
      repository.update.mockResolvedValue(undefined);
      notification.notifyRequestApproved.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.update).toHaveBeenCalledWith(
        'wr-123',
        expect.objectContaining({
          updatedBy: 'approver-456',
        }),
      );
    });
  });
});

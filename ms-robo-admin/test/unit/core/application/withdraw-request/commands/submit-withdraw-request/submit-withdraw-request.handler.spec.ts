import { SubmitWithdrawRequestHandler } from '@core/application/withdraw-request/commands/submit-withdraw-request/submit-withdraw-request.handler';
import { SubmitWithdrawRequestCommand } from '@core/application/withdraw-request/commands/submit-withdraw-request/submit-withdraw-request.command';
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

describe('SubmitWithdrawRequestHandler', () => {
  let handler: SubmitWithdrawRequestHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    handler = new SubmitWithdrawRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should submit withdraw request successfully', async () => {
      // Arrange
      const command = new SubmitWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000001',
        '192.168.1.1',
      );

      const submittedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(submittedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.DRAFT);
      expect(result.currentStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.message).toBe('Request submitted for approval');
    });

    it('should throw WithdrawRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const command = new SubmitWithdrawRequestCommand(
        'REQ-99999999',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw InvalidStatusTransitionError when request is not in DRAFT status', async () => {
      // Arrange
      const approvedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      const command = new SubmitWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError when request is already pending approval', async () => {
      // Arrange
      const pendingRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      const command = new SubmitWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(pendingRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidStatusTransitionError,
      );
    });

    it('should update status to PENDING_APPROVAL', async () => {
      // Arrange
      const command = new SubmitWithdrawRequestCommand(
        'REQ-00000001',
        'submitter',
        TEST_IPS.DEFAULT,
      );

      const submittedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(submittedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_APPROVAL,
          updatedBy: 'submitter',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should send notification after submitting request', async () => {
      // Arrange
      const command = new SubmitWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000001',
      );

      const submittedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(submittedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestSubmitted).toHaveBeenCalledWith(
        submittedRequest,
      );
    });

    it('should work without optional submittedIp', async () => {
      // Arrange
      const command = new SubmitWithdrawRequestCommand(
        'REQ-00000001',
        'USR-00000001',
        // No IP provided
      );

      const submittedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      repository.findById
        .mockResolvedValueOnce(mockRequest as any)
        .mockResolvedValueOnce(submittedRequest as any);
      repository.update.mockResolvedValue(undefined as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_APPROVAL,
          updatedBy: 'USR-00000001',
          updatedIp: undefined,
        }),
      );
    });
  });
});

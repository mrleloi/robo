import { CreateRequestCancellationHandler } from '@core/application/withdraw-request/commands/create-request-cancellation/create-request-cancellation.handler';
import { CreateRequestCancellationCommand } from '@core/application/withdraw-request/commands/create-request-cancellation/create-request-cancellation.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  OriginalRequestNotFoundError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CreateRequestCancellationHandler', () => {
  let handler: CreateRequestCancellationHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;

  const mockOriginalRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCancellationRequest = {
    id: 'REQ-00000002',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.REQUEST_CANCELLATION,
    status: AccountRequestStatus.DRAFT,
    details: {
      originalRequestId: 'REQ-00000001',
      originalRequestType: AccountRequestType.FUND_WITHDRAWAL,
      cancellationReason: 'Changed my mind',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    handler = new CreateRequestCancellationHandler(repository, notification);
  });

  describe('execute', () => {
    it('should create request cancellation successfully', async () => {
      // Arrange
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Changed my mind',
        'USR-00000001',
        '192.168.1.1',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest as any);
      repository.create.mockResolvedValue(mockCancellationRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000002');
      expect(result.status).toBe(AccountRequestStatus.DRAFT);
      expect(result.message).toBe('Request cancellation created successfully');
    });

    it('should throw OriginalRequestNotFoundError when original request does not exist', async () => {
      // Arrange
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-99999999',
        'Changed my mind',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OriginalRequestNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedCancellationError when requester is not the original requester', async () => {
      // Arrange
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000002', // Different user
        'REQ-00000001',
        'Changed my mind',
        'USR-00000002',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UnauthorizedCancellationError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw RequestNotCancellableError when original request is already approved', async () => {
      // Arrange
      const approvedRequest = {
        ...mockOriginalRequest,
        status: AccountRequestStatus.APPROVED,
      };

      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Changed my mind',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when original request is completed', async () => {
      // Arrange
      const completedRequest = {
        ...mockOriginalRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Changed my mind',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should allow cancellation of PENDING_APPROVAL requests', async () => {
      // Arrange
      const pendingRequest = {
        ...mockOriginalRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Changed my mind',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(pendingRequest as any);
      repository.create.mockResolvedValue(mockCancellationRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
    });

    it('should create request with correct details', async () => {
      // Arrange
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Found a better option',
        'admin',
        TEST_IPS.DEFAULT,
      );

      repository.findById.mockResolvedValue(mockOriginalRequest as any);
      repository.create.mockResolvedValue(mockCancellationRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'USR-00000001',
          requestType: AccountRequestType.REQUEST_CANCELLATION,
          status: AccountRequestStatus.DRAFT,
          details: {
            originalRequestId: 'REQ-00000001',
            originalRequestType: AccountRequestType.FUND_WITHDRAWAL,
            cancellationReason: 'Found a better option',
          },
          createdBy: 'admin',
          createdIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should set expiry date 7 days from now for cancellation requests', async () => {
      // Arrange
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Changed my mind',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest as any);
      repository.create.mockResolvedValue(mockCancellationRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      const createCall = repository.create.mock.calls[0][0];
      const expectedExpiry = new Date();
      expectedExpiry.setDate(expectedExpiry.getDate() + 7);

      // Allow 1 minute tolerance
      const expiryDiff = Math.abs(
        createCall.expiresAt!.getTime() - expectedExpiry.getTime(),
      );
      expect(expiryDiff).toBeLessThan(60000);
    });

    it('should send notification after creating cancellation request', async () => {
      // Arrange
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'USR-00000001',
        'REQ-00000001',
        'Changed my mind',
        'USR-00000001',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest as any);
      repository.create.mockResolvedValue(mockCancellationRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockCancellationRequest,
      );
    });
  });
});

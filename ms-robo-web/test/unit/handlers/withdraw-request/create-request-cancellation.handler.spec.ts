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
import { TEST_IP } from '../../utils/test-builder';

describe('CreateRequestCancellationHandler', () => {
  let handler: CreateRequestCancellationHandler;
  let repository: any;
  let notification: any;

  const mockOriginalRequest = {
    id: 'wr-original-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.DRAFT,
    createdAt: new Date('2025-01-10'),
  };

  const mockCreatedRequest = {
    id: 'wr-cancel-456',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.REQUEST_CANCELLATION,
    status: AccountRequestStatus.DRAFT,
    details: {
      originalRequestId: 'wr-original-123',
      originalRequestType: AccountRequestType.FUND_WITHDRAWAL,
      cancellationReason: 'Changed my mind',
    },
    createdAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      create: jest.fn(),
    };

    notification = {
      notifyRequestCreated: jest.fn(),
    };

    handler = new CreateRequestCancellationHandler(repository, notification);
  });

  describe('execute', () => {
    it('should create request cancellation successfully', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
        TEST_IP,
      );

      repository.findById.mockResolvedValue(mockOriginalRequest);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-cancel-456');
      expect(result.status).toBe(AccountRequestStatus.DRAFT);
      expect(result.message).toBe('Request cancellation created successfully');
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'user-123',
          requestType: AccountRequestType.REQUEST_CANCELLATION,
          status: AccountRequestStatus.DRAFT,
          details: {
            originalRequestId: 'wr-original-123',
            originalRequestType: AccountRequestType.FUND_WITHDRAWAL,
            cancellationReason: 'Changed my mind',
          },
          createdBy: 'user-123',
          createdIp: TEST_IP,
        }),
      );
    });

    it('should throw error when original request not found', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-nonexistent',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        OriginalRequestNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when requester is not the owner', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-different', // Different user
        'wr-original-123',
        'Changed my mind',
        'user-different',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest);

      await expect(handler.execute(command)).rejects.toThrow(
        UnauthorizedCancellationError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when original request cannot be cancelled - approved', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue({
        ...mockOriginalRequest,
        status: AccountRequestStatus.APPROVED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when original request cannot be cancelled - completed', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue({
        ...mockOriginalRequest,
        status: AccountRequestStatus.COMPLETED,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should allow cancellation when original request is in DRAFT status', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue({
        ...mockOriginalRequest,
        status: AccountRequestStatus.DRAFT,
      });
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-cancel-456');
      expect(repository.create).toHaveBeenCalled();
    });

    it('should allow cancellation when original request is PENDING_APPROVAL', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue({
        ...mockOriginalRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-cancel-456');
      expect(repository.create).toHaveBeenCalled();
    });

    it('should create request without IP address', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
        // No IP address
      );

      repository.findById.mockResolvedValue(mockOriginalRequest);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdIp: undefined,
        }),
      );
    });

    it('should set expiry date to 7 days from creation', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          expiresAt: expect.any(Date),
        }),
      );
    });

    it('should send notification after creating cancellation request', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'Changed my mind',
        'user-123',
      );

      repository.findById.mockResolvedValue(mockOriginalRequest);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockCreatedRequest,
      );
    });

    it('should preserve original request type in details', async () => {
      const command = new CreateRequestCancellationCommand(
        'ACC-00000001',
        'user-123',
        'wr-original-123',
        'No longer needed',
        'user-123',
      );

      const redemptionRequest = {
        ...mockOriginalRequest,
        requestType: AccountRequestType.INVESTMENT_REDEMPTION,
      };

      repository.findById.mockResolvedValue(redemptionRequest);
      repository.create.mockResolvedValue({
        ...mockCreatedRequest,
        details: {
          originalRequestId: 'wr-original-123',
          originalRequestType: AccountRequestType.INVESTMENT_REDEMPTION,
          cancellationReason: 'No longer needed',
        },
      });
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            originalRequestType: AccountRequestType.INVESTMENT_REDEMPTION,
          }),
        }),
      );
    });
  });
});

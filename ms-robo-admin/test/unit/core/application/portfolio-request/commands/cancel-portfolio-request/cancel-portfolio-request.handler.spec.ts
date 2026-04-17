import { CancelPortfolioRequestHandler } from '@core/application/portfolio-request/commands/cancel-portfolio-request/cancel-portfolio-request.handler';
import { CancelPortfolioRequestCommand } from '@core/application/portfolio-request/commands/cancel-portfolio-request/cancel-portfolio-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  RequestNotCancellableError,
} from '@core/domain/portfolio-request/errors';
import type {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import {
  createMockPortfolioRequestRepository,
  createMockPortfolioRequestNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CancelPortfolioRequestHandler', () => {
  let handler: CancelPortfolioRequestHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let notificationPort: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    status: AccountRequestStatus.PENDING_APPROVAL,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioRequestRepository();
    notificationPort = createMockPortfolioRequestNotificationPort();

    handler = new CancelPortfolioRequestHandler(repository, notificationPort);
  });

  describe('execute', () => {
    it('should cancel portfolio request successfully', async () => {
      // Arrange
      const command = new CancelPortfolioRequestCommand(
        'REQ-00000001',
        1,
        'Changed my mind',
        'admin',
        '192.168.1.1',
      );

      const cancelledRequest = {
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
        rejectionReason: 'Changed my mind',
      };

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue(cancelledRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.request.status).toBe(AccountRequestStatus.CANCELLED);
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const command = new CancelPortfolioRequestCommand(
        'REQ-99999999',
        1,
        'Cancel reason',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw RequestNotCancellableError when request is already completed', async () => {
      // Arrange
      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      const command = new CancelPortfolioRequestCommand('REQ-00000001', 1);

      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is already cancelled', async () => {
      // Arrange
      const cancelledRequest = {
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      };

      const command = new CancelPortfolioRequestCommand('REQ-00000001', 1);

      repository.findById.mockResolvedValue(cancelledRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should update request with cancellation details', async () => {
      // Arrange
      const command = new CancelPortfolioRequestCommand(
        'REQ-00000001',
        1,
        'Budget constraints',
        'user1',
        TEST_IPS.DEFAULT,
      );

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.CANCELLED,
          rejectionReason: 'Budget constraints',
          updatedBy: 'user1',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should send notification after cancellation', async () => {
      // Arrange
      const command = new CancelPortfolioRequestCommand('REQ-00000001', 1);

      const cancelledRequest = {
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      };

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue(cancelledRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notificationPort.notifyRequestCancelled).toHaveBeenCalledWith(
        cancelledRequest,
      );
    });

    it('should use system as default updatedBy when not provided', async () => {
      // Arrange
      const command = new CancelPortfolioRequestCommand('REQ-00000001', 1);

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          updatedBy: 'system',
        }),
      );
    });
  });
});

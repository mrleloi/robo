import { RejectPortfolioRequestHandler } from '@core/application/portfolio-request/commands/reject-portfolio-request/reject-portfolio-request.handler';
import { RejectPortfolioRequestCommand } from '@core/application/portfolio-request/commands/reject-portfolio-request/reject-portfolio-request.command';
import { RejectPortfolioRequestResult } from '@core/application/portfolio-request/commands/reject-portfolio-request/reject-portfolio-request.result';
import type {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
  PortfolioRequestInvalidStatusTransitionError,
} from '@core/domain/portfolio-request/errors';
import {
  createMockPortfolioRequestRepository,
  createMockPortfolioRequestNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('RejectPortfolioRequestHandler', () => {
  let handler: RejectPortfolioRequestHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let notification: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockPendingRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: 'CREATE_PORTFOLIO',
    status: AccountRequestStatus.PENDING_APPROVAL,
    details: { templateId: 'TMPL-001' },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockRejectedRequest = {
    ...mockPendingRequest,
    status: AccountRequestStatus.REJECTED,
    approverId: 'USR-00000002',
    rejectionReason: 'Insufficient documentation',
  };

  beforeEach(() => {
    repository = createMockPortfolioRequestRepository();
    notification = createMockPortfolioRequestNotificationPort();

    handler = new RejectPortfolioRequestHandler(repository, notification);
  });

  describe('execute', () => {
    it('should reject request successfully', async () => {
      // Arrange
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Insufficient documentation',
        'rejector',
        '192.168.1.1',
      );

      repository.findById.mockResolvedValue(mockPendingRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(RejectPortfolioRequestResult);
      expect(result.request.status).toBe(AccountRequestStatus.REJECTED);
      expect(result.reason).toBe('Insufficient documentation');
    });

    it('should update request with rejection info', async () => {
      // Arrange
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Risk assessment failed',
        'rejector',
        TEST_IPS.DEFAULT,
      );

      repository.findById.mockResolvedValue(mockPendingRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.REJECTED,
          approverId: 'USR-00000002',
          rejectionReason: 'Risk assessment failed',
          updatedBy: 'rejector',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should throw PortfolioRequestNotFoundError when request not found', async () => {
      // Arrange
      const command = new RejectPortfolioRequestCommand(
        'REQ-NONEXISTENT',
        'USR-00000002',
        'Test reason',
        'rejector',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw RequestAlreadyProcessedError when already rejected', async () => {
      // Arrange
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Another reason',
        'rejector',
      );

      repository.findById.mockResolvedValue(mockRejectedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw InvalidStatusTransitionError when already approved', async () => {
      // Arrange - APPROVED is not a final status, but APPROVED→REJECTED is not a valid transition
      const approvedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.APPROVED,
      };
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Test reason',
        'rejector',
      );

      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should throw RequestAlreadyProcessedError when cancelled', async () => {
      // Arrange
      const cancelledRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.CANCELLED,
      };
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Test reason',
        'rejector',
      );

      repository.findById.mockResolvedValue(cancelledRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw InvalidStatusTransitionError for invalid status', async () => {
      // Arrange
      const draftRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.DRAFT,
      };
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'Test reason',
        'rejector',
      );

      repository.findById.mockResolvedValue(draftRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should send notification with reason after rejection', async () => {
      // Arrange
      const reason = 'Documentation incomplete';
      const command = new RejectPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        reason,
        'rejector',
      );

      repository.findById.mockResolvedValue(mockPendingRequest as any);
      repository.update.mockResolvedValue(mockRejectedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestRejected).toHaveBeenCalledWith(
        mockRejectedRequest,
        reason,
      );
    });
  });
});

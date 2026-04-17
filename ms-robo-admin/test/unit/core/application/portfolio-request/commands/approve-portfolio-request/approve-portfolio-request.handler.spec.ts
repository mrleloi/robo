import { ApprovePortfolioRequestHandler } from '@core/application/portfolio-request/commands/approve-portfolio-request/approve-portfolio-request.handler';
import { ApprovePortfolioRequestCommand } from '@core/application/portfolio-request/commands/approve-portfolio-request/approve-portfolio-request.command';
import { ApprovePortfolioRequestResult } from '@core/application/portfolio-request/commands/approve-portfolio-request/approve-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import type { SubmissionRepositoryPort } from '@core/application/questionnaire/ports';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
  PortfolioRequestInvalidStatusTransitionError,
} from '@core/domain/portfolio-request/errors';
import {
  createMockPortfolioRequestRepository,
  createMockPortfolioRequestNotificationPort,
  createMockSubmissionRepository,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('ApprovePortfolioRequestHandler', () => {
  let handler: ApprovePortfolioRequestHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let submissionRepository: jest.Mocked<SubmissionRepositoryPort>;
  let notification: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockPendingRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: 'CREATE_PORTFOLIO',
    status: AccountRequestStatus.PENDING_APPROVAL,
    details: { suggestedPortfolioId: 'PTF-00000001' },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockApprovedRequest = {
    ...mockPendingRequest,
    status: AccountRequestStatus.APPROVED,
    approverId: 'USR-00000002',
    approvedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioRequestRepository();
    submissionRepository = createMockSubmissionRepository();
    notification = createMockPortfolioRequestNotificationPort();

    handler = new ApprovePortfolioRequestHandler(
      repository,
      submissionRepository,
      notification,
    );
  });

  describe('execute', () => {
    it('should approve request successfully', async () => {
      // Arrange
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
        '192.168.1.1',
      );

      repository.findById.mockResolvedValue(mockPendingRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(ApprovePortfolioRequestResult);
      expect(result.request.status).toBe(AccountRequestStatus.APPROVED);
      expect(notification.notifyRequestApproved).toHaveBeenCalledWith(
        mockApprovedRequest,
      );
    });

    it('should update request with approval info', async () => {
      // Arrange
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
        TEST_IPS.DEFAULT,
      );

      repository.findById.mockResolvedValue(mockPendingRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.APPROVED,
          approverId: 'USR-00000002',
          updatedBy: 'approver',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should throw PortfolioRequestNotFoundError when request not found', async () => {
      // Arrange
      const command = new ApprovePortfolioRequestCommand(
        'REQ-NONEXISTENT',
        'USR-00000002',
        'approver',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw InvalidStatusTransitionError when already approved', async () => {
      // Arrange - APPROVED is not a final status, but APPROVED→APPROVED is not a valid transition
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
      );

      repository.findById.mockResolvedValue(mockApprovedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should throw RequestAlreadyProcessedError when already rejected', async () => {
      // Arrange
      const rejectedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.REJECTED,
      };
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
      );

      repository.findById.mockResolvedValue(rejectedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when already cancelled', async () => {
      // Arrange
      const cancelledRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.CANCELLED,
      };
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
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
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
      );

      repository.findById.mockResolvedValue(draftRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should send notification after approval', async () => {
      // Arrange
      const command = new ApprovePortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'approver',
      );

      repository.findById.mockResolvedValue(mockPendingRequest as any);
      repository.update.mockResolvedValue(mockApprovedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestApproved).toHaveBeenCalledTimes(1);
    });
  });
});

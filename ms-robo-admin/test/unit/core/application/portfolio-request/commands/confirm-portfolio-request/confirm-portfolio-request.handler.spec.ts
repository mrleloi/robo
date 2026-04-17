import { ConfirmPortfolioRequestHandler } from '@core/application/portfolio-request/commands/confirm-portfolio-request/confirm-portfolio-request.handler';
import { ConfirmPortfolioRequestCommand } from '@core/application/portfolio-request/commands/confirm-portfolio-request/confirm-portfolio-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  UnauthorizedConfirmationError,
  PortfolioRequestInvalidStatusTransitionError,
  RequestAlreadyConfirmedError,
} from '@core/domain/portfolio-request/errors';
import type {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import type { SubmissionRepositoryPort } from '@core/application/questionnaire/ports';
import {
  createMockPortfolioRequestRepository,
  createMockPortfolioRequestNotificationPort,
  createMockSubmissionRepository,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('ConfirmPortfolioRequestHandler', () => {
  let handler: ConfirmPortfolioRequestHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let submissionRepository: jest.Mocked<SubmissionRepositoryPort>;
  let notificationPort: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.PORTFOLIO_CHANGE,
    status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
    details: {
      targetUserId: 'USR-00000002',
      suggestedPortfolioId: 'PTF-00000001',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioRequestRepository();
    submissionRepository = createMockSubmissionRepository();
    notificationPort = createMockPortfolioRequestNotificationPort();

    handler = new ConfirmPortfolioRequestHandler(
      repository,
      submissionRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should confirm portfolio request successfully', async () => {
      // Arrange
      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
        '192.168.1.1',
      );

      const confirmedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue(confirmedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.newStatus).toBe(AccountRequestStatus.APPROVED);
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const command = new ConfirmPortfolioRequestCommand(
        'REQ-99999999',
        'USR-00000002',
        'user',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw UnauthorizedConfirmationError when user is not the target user', async () => {
      // Arrange
      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-99999999', // Different user
        'user',
      );

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UnauthorizedConfirmationError,
      );
    });

    it('should throw RequestAlreadyConfirmedError when request is already approved', async () => {
      // Arrange
      const approvedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
      );

      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyConfirmedError,
      );
    });

    it('should throw RequestAlreadyConfirmedError when request is completed', async () => {
      // Arrange
      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
      );

      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyConfirmedError,
      );
    });

    it('should throw PortfolioRequestInvalidStatusTransitionError when request has invalid status', async () => {
      // Arrange
      const pendingRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };

      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
      );

      repository.findById.mockResolvedValue(pendingRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should update request with confirmation details', async () => {
      // Arrange
      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
        TEST_IPS.DEFAULT,
      );

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.APPROVED,
          updatedBy: 'user',
          updatedIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should send notifications after confirmation', async () => {
      // Arrange
      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
      );

      const confirmedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue(confirmedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notificationPort.notifyUserConfirmed).toHaveBeenCalledWith(
        confirmedRequest,
      );
      expect(notificationPort.notifyRequestApproved).toHaveBeenCalledWith(
        confirmedRequest,
      );
    });

    it('should return confirmation timestamp', async () => {
      // Arrange
      const command = new ConfirmPortfolioRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'user',
      );

      const confirmedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
      };

      repository.findById.mockResolvedValue(mockRequest as any);
      repository.update.mockResolvedValue(confirmedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.confirmedAt).toBeInstanceOf(Date);
    });
  });
});

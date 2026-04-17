import { ProcessPortfolioRequestHandler } from '@core/application/portfolio-request/commands/process-portfolio-request/process-portfolio-request.handler';
import { ProcessPortfolioRequestCommand } from '@core/application/portfolio-request/commands/process-portfolio-request/process-portfolio-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
  PortfolioRequestInvalidStatusTransitionError,
} from '@core/domain/portfolio-request/errors';
import type {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import type { SubmissionRepositoryPort } from '@core/application/questionnaire/ports';
import {
  createMockPortfolioRequestRepository,
  createMockSubmissionRepository,
  createMockPortfolioRequestNotificationPort,
} from '@test/helpers';

describe('ProcessPortfolioRequestHandler', () => {
  let handler: ProcessPortfolioRequestHandler;
  let portfolioRequestRepository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let submissionRepository: jest.Mocked<SubmissionRepositoryPort>;
  let notificationPort: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
    status: AccountRequestStatus.APPROVED,
    details: {
      submissionId: 'SUB-00000001',
      suggestedPortfolioId: 'PTF-00000001',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    portfolioRequestRepository = createMockPortfolioRequestRepository();
    submissionRepository = createMockSubmissionRepository();
    notificationPort = createMockPortfolioRequestNotificationPort();

    handler = new ProcessPortfolioRequestHandler(
      portfolioRequestRepository,
      submissionRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const command = new ProcessPortfolioRequestCommand(
        'REQ-99999999',
        'admin',
      );

      portfolioRequestRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is already completed', async () => {
      // Arrange
      const completedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
      };

      const command = new ProcessPortfolioRequestCommand(
        'REQ-00000001',
        'admin',
      );

      portfolioRequestRepository.findById.mockResolvedValue(
        completedRequest as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is cancelled', async () => {
      // Arrange
      const cancelledRequest = {
        ...mockRequest,
        status: AccountRequestStatus.CANCELLED,
      };

      const command = new ProcessPortfolioRequestCommand(
        'REQ-00000001',
        'admin',
      );

      portfolioRequestRepository.findById.mockResolvedValue(
        cancelledRequest as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw InvalidStatusTransitionError for APPROVED status since APPROVED -> PROCESSING is no longer valid', async () => {
      // Arrange - APPROVED has no valid transitions now (processing is done inline during approve/confirm)
      const command = new ProcessPortfolioRequestCommand(
        'REQ-00000001',
        'admin',
      );

      portfolioRequestRepository.findById.mockResolvedValue(mockRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError for PENDING_APPROVAL status', async () => {
      // Arrange
      const pendingRequest = {
        ...mockRequest,
        status: AccountRequestStatus.PENDING_APPROVAL,
      };
      const command = new ProcessPortfolioRequestCommand(
        'REQ-00000001',
        'admin',
      );

      portfolioRequestRepository.findById.mockResolvedValue(
        pendingRequest as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });

    it('should throw InvalidStatusTransitionError for DRAFT status', async () => {
      // Arrange
      const draftRequest = {
        ...mockRequest,
        status: AccountRequestStatus.DRAFT,
      };
      const command = new ProcessPortfolioRequestCommand(
        'REQ-00000001',
        'admin',
      );

      portfolioRequestRepository.findById.mockResolvedValue(
        draftRequest as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });
  });
});

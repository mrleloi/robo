import { ProcessPortfolioRequestHandler } from '@core/application/portfolio-request/commands/process-portfolio-request/process-portfolio-request.handler';
import { ProcessPortfolioRequestCommand } from '@core/application/portfolio-request/commands/process-portfolio-request/process-portfolio-request.command';
import { TestBuilder, TEST_IP } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
  PortfolioRequestSubmissionNotFoundError,
} from '@core/domain/portfolio-request/errors';

describe('ProcessPortfolioRequestHandler', () => {
  let handler: ProcessPortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let submissionRepository: any;
  let notificationPort: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    submissionRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    notificationPort = {
      notifyRequestCompleted: jest.fn(),
    };
    handler = new ProcessPortfolioRequestHandler(
      portfolioRequestRepository,
      submissionRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should process approved request successfully', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        details: {
          submissionId: 'sub-123',
          suggestedPortfolioId: 'ptf-new',
        },
      });
      const submission = TestBuilder.createSubmission({
        id: 'sub-123',
      });
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);
      portfolioRequestRepository.update
        .mockResolvedValueOnce(approvedRequest) // PROCESSING update
        .mockResolvedValueOnce(completedRequest); // COMPLETED update
      submissionRepository.findById.mockResolvedValue(submission);
      submissionRepository.update.mockResolvedValue(submission);

      const command = new ProcessPortfolioRequestCommand(
        'req-123',
        'system',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(portfolioRequestRepository.findById).toHaveBeenCalledWith(
        'req-123',
      );
      expect(portfolioRequestRepository.update).toHaveBeenCalledWith(
        'req-123',
        expect.objectContaining({
          status: AccountRequestStatus.PROCESSING,
        }),
      );
      expect(submissionRepository.findById).toHaveBeenCalledWith('sub-123');
      expect(submissionRepository.update).toHaveBeenCalledWith('sub-123', {
        portfolioId: 'ptf-new',
      });
      expect(notificationPort.notifyRequestCompleted).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      portfolioRequestRepository.findById.mockResolvedValue(null);

      const command = new ProcessPortfolioRequestCommand(
        'non-existent',
        'system',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is completed', async () => {
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(completedRequest);

      const command = new ProcessPortfolioRequestCommand('req-123', 'system');

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is rejected', async () => {
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(rejectedRequest);

      const command = new ProcessPortfolioRequestCommand('req-123', 'system');

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw PortfolioRequestSubmissionNotFoundError when submission not found', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        details: {
          submissionId: 'non-existent-sub',
          suggestedPortfolioId: 'ptf-new',
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);
      portfolioRequestRepository.update.mockResolvedValue(approvedRequest);
      submissionRepository.findById.mockResolvedValue(null);

      const command = new ProcessPortfolioRequestCommand('req-123', 'system');

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestSubmissionNotFoundError,
      );
    });

    it('should mark request as failed on error', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        details: {
          submissionId: 'sub-123',
          suggestedPortfolioId: 'ptf-new',
        },
      });
      const failedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.FAILED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);
      portfolioRequestRepository.update
        .mockResolvedValueOnce(approvedRequest) // PROCESSING update
        .mockResolvedValueOnce(failedRequest); // FAILED update
      submissionRepository.findById.mockResolvedValue(null); // will throw

      const command = new ProcessPortfolioRequestCommand('req-123', 'system');

      await expect(handler.execute(command)).rejects.toThrow();

      expect(portfolioRequestRepository.update).toHaveBeenLastCalledWith(
        'req-123',
        expect.objectContaining({
          status: AccountRequestStatus.FAILED,
        }),
      );
    });

    it('should assign portfolio to submission', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        details: {
          submissionId: 'sub-123',
          suggestedPortfolioId: 'portfolio-xyz',
        },
      });
      const submission = TestBuilder.createSubmission({
        id: 'sub-123',
      });
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);
      portfolioRequestRepository.update
        .mockResolvedValueOnce(approvedRequest)
        .mockResolvedValueOnce(completedRequest);
      submissionRepository.findById.mockResolvedValue(submission);
      submissionRepository.update.mockResolvedValue(submission);

      const command = new ProcessPortfolioRequestCommand('req-123', 'system');

      const result = await handler.execute(command);

      expect(submissionRepository.update).toHaveBeenCalledWith('sub-123', {
        portfolioId: 'portfolio-xyz',
      });
      expect(result.assignedPortfolioId).toBe('portfolio-xyz');
    });

    it('should set processedAt timestamp on completion', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        details: {
          submissionId: 'sub-123',
          suggestedPortfolioId: 'ptf-new',
        },
      });
      const submission = TestBuilder.createSubmission({ id: 'sub-123' });
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);
      portfolioRequestRepository.update
        .mockResolvedValueOnce(approvedRequest)
        .mockResolvedValueOnce(completedRequest);
      submissionRepository.findById.mockResolvedValue(submission);
      submissionRepository.update.mockResolvedValue(submission);

      const command = new ProcessPortfolioRequestCommand('req-123', 'system');

      const result = await handler.execute(command);

      expect(result.processedAt).toBeDefined();
      expect(result.processedAt).toBeInstanceOf(Date);
    });
  });
});

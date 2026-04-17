import { CreateAdminPortfolioRequestHandler } from '@core/application/portfolio-request/commands/create-admin-portfolio-request/create-admin-portfolio-request.handler';
import { CreateAdminPortfolioRequestCommand } from '@core/application/portfolio-request/commands/create-admin-portfolio-request/create-admin-portfolio-request.command';
import {
  TestBuilder,
  TEST_IP_LAN,
  TEST_IP_PRIVATE,
} from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';
import {
  PortfolioNotFoundError,
  PortfolioRequestSubmissionNotFoundError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
} from '@core/domain/portfolio-request/errors';

describe('CreateAdminPortfolioRequestHandler', () => {
  let handler: CreateAdminPortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let portfolioRepository: any;
  let submissionRepository: any;
  let notificationPort: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };
    portfolioRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      findByIdWithSubmission: jest.fn(),
    };
    submissionRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      updateAnswers: jest.fn(),
      findByIdWithAnswers: jest.fn(),
    };
    notificationPort = {
      notifyAdminRequestCreated: jest.fn(),
      notifyPendingUserConfirmation: jest.fn(),
    };
    handler = new CreateAdminPortfolioRequestHandler(
      portfolioRequestRepository,
      portfolioRepository,
      submissionRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should create admin portfolio request successfully', async () => {
      const currentPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-old',
        riskLevel: 'low',
      });
      const suggestedPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-new',
        riskLevel: 'medium',
      });
      const submission = TestBuilder.createSubmission({
        id: 'sub-123',
        answers: [],
      });
      const createdRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: currentPortfolio,
        submission: submission,
      });
      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      submissionRepository.updateAnswers.mockResolvedValue(undefined);
      submissionRepository.findByIdWithAnswers.mockResolvedValue({
        ...submission,
        answers: [],
      });
      portfolioRequestRepository.create.mockResolvedValue(createdRequest);

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'ptf-old',
        'ptf-new',
        'Risk profile reassessment',
        [{ questionId: 'q1', answer: 'A' }],
        'admin-123',
        TEST_IP_LAN,
      );

      const result = await handler.execute(command);

      expect(portfolioRepository.findByIdWithSubmission).toHaveBeenCalledWith(
        'ptf-old',
      );
      expect(portfolioRepository.findById).toHaveBeenCalledWith('ptf-new');
      expect(portfolioRequestRepository.hasPendingRequest).toHaveBeenCalledWith(
        'acc-123',
        AccountRequestType.PORTFOLIO_CHANGE,
      );
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'acc-123',
          requesterId: 'admin-123',
          requestType: AccountRequestType.PORTFOLIO_CHANGE,
          status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
        }),
      );
      expect(notificationPort.notifyAdminRequestCreated).toHaveBeenCalled();
      expect(notificationPort.notifyPendingUserConfirmation).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw PortfolioNotFoundError when current portfolio not found', async () => {
      portfolioRepository.findByIdWithSubmission.mockResolvedValue(null);

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'non-existent',
        'ptf-new',
        'Reason',
        [],
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw PortfolioRequestSubmissionNotFoundError when no submission linked', async () => {
      const portfolio = TestBuilder.createPortfolio({ id: 'ptf-old' });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: portfolio,
        submission: null, // no submission
      });

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'ptf-old',
        'ptf-new',
        'Reason',
        [],
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestSubmissionNotFoundError,
      );
    });

    it('should throw NoPortfolioChangeRequiredError when portfolios are same', async () => {
      const portfolio = TestBuilder.createPortfolio({ id: 'ptf-123' });
      const submission = TestBuilder.createSubmission({ id: 'sub-123' });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: portfolio,
        submission: submission,
      });

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'ptf-123',
        'ptf-123', // same portfolio
        'Reason',
        [],
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        NoPortfolioChangeRequiredError,
      );
    });

    it('should throw PortfolioNotFoundError when suggested portfolio not found', async () => {
      const currentPortfolio = TestBuilder.createPortfolio({ id: 'ptf-old' });
      const submission = TestBuilder.createSubmission({ id: 'sub-123' });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: currentPortfolio,
        submission: submission,
      });
      portfolioRepository.findById.mockResolvedValue(null);

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'ptf-old',
        'non-existent',
        'Reason',
        [],
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      const currentPortfolio = TestBuilder.createPortfolio({ id: 'ptf-old' });
      const suggestedPortfolio = TestBuilder.createPortfolio({ id: 'ptf-new' });
      const submission = TestBuilder.createSubmission({ id: 'sub-123' });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: currentPortfolio,
        submission: submission,
      });
      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(true);

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'ptf-old',
        'ptf-new',
        'Reason',
        [],
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should update submission answers before creating request', async () => {
      const currentPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-old',
        riskLevel: 'low',
      });
      const suggestedPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-new',
        riskLevel: 'high',
      });
      const submission = TestBuilder.createSubmission({ id: 'sub-123' });
      const createdRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
      });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: currentPortfolio,
        submission: submission,
      });
      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      submissionRepository.updateAnswers.mockResolvedValue(undefined);
      submissionRepository.findByIdWithAnswers.mockResolvedValue({
        ...submission,
        answers: [],
      });
      portfolioRequestRepository.create.mockResolvedValue(createdRequest);

      const answers = [
        { questionId: 'q1', answer: 'A' },
        { questionId: 'q2', answer: 'B' },
      ];

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'user-123',
        'acc-123',
        'ptf-old',
        'ptf-new',
        'Reason',
        answers,
        'admin-123',
        TEST_IP_PRIVATE,
      );

      await handler.execute(command);

      expect(submissionRepository.updateAnswers).toHaveBeenCalledWith(
        'sub-123',
        answers,
        { updatedBy: 'admin-123', updatedIp: TEST_IP_PRIVATE },
      );
    });

    it('should include target user ID in request details', async () => {
      const currentPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-old',
        riskLevel: 'low',
      });
      const suggestedPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-new',
        riskLevel: 'medium',
      });
      const submission = TestBuilder.createSubmission({ id: 'sub-123' });
      const createdRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
      });

      portfolioRepository.findByIdWithSubmission.mockResolvedValue({
        portfolio: currentPortfolio,
        submission: submission,
      });
      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      submissionRepository.updateAnswers.mockResolvedValue(undefined);
      submissionRepository.findByIdWithAnswers.mockResolvedValue({
        ...submission,
        answers: [],
      });
      portfolioRequestRepository.create.mockResolvedValue(createdRequest);

      const command = new CreateAdminPortfolioRequestCommand(
        'admin-123',
        'target-user-456',
        'acc-123',
        'ptf-old',
        'ptf-new',
        'Reason',
        [],
        'admin-123',
      );

      await handler.execute(command);

      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            targetUserId: 'target-user-456',
            initiatedBy: 'admin',
          }),
        }),
      );
    });
  });
});

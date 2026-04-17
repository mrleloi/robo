import { ForbiddenException } from '@nestjs/common';
import { CreateTrRiskProfileRequestHandler } from '@core/application/tr/commands/create-tr-risk-profile-request/create-tr-risk-profile-request.handler';
import { CreateTrRiskProfileRequestCommand } from '@core/application/tr/commands/create-tr-risk-profile-request/create-tr-risk-profile-request.command';
import { CreateTrRiskProfileRequestResult } from '@core/application/tr/commands/create-tr-risk-profile-request/create-tr-risk-profile-request.result';
import {
  QuestionNotFoundError,
  InvalidAnswerError,
} from '@core/domain/questionnaire/errors';
import { DuplicatePendingRequestError } from '@core/domain/portfolio-request/errors';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';
import { TestBuilder, TEST_IP } from '../../utils/test-builder';

describe('CreateTrRiskProfileRequestHandler', () => {
  let handler: CreateTrRiskProfileRequestHandler;
  let questionRepository: any;
  let submissionRepository: any;
  let portfolioRequestRepository: any;
  let portfolioRepository: any;
  let notificationPort: any;
  let portfolioAccountService: any;
  let trAccessService: any;
  let userRepository: any;
  let logger: any;

  const trUserId = 'tr-user-1';
  const targetUserId = 'target-user-1';
  const companyId = 'company-1';

  const mockQuestion = (
    id: string,
    name: string,
    options: { value: string; score: number }[],
  ) => ({
    id,
    name,
    answerType: 'SINGLE_CHOICE',
    answerOptions: options.map((opt) => ({
      value: opt.value,
      score: opt.score,
    })),
  });

  const defaultQuestions = [
    mockQuestion('q-1', 'Risk Tolerance', [
      { value: 'high', score: 5 },
      { value: 'medium', score: 10 },
      { value: 'low', score: 15 },
    ]),
    mockQuestion('q-2', 'Investment Horizon', [
      { value: 'short', score: 15 },
      { value: 'long', score: 5 },
    ]),
  ];

  const defaultAnswers = [
    { questionId: 'q-1', answer: 'high' },
    { questionId: 'q-2', answer: 'long' },
  ];

  beforeEach(() => {
    questionRepository = {
      findById: jest.fn(),
    };
    submissionRepository = {
      create: jest.fn(),
      createAnswers: jest.fn(),
    };
    portfolioRequestRepository = {
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };
    portfolioRepository = {
      findModelPortfolioByCompanyAndRiskLevel: jest.fn(),
    };
    notificationPort = {
      notifyPendingUserConfirmation: jest.fn(),
    };
    portfolioAccountService = {
      createAccountForPortfolio: jest.fn(),
    };
    trAccessService = {
      validateTrManagesClient: jest.fn(),
    };
    userRepository = {
      findById: jest.fn(),
    };
    logger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      setContext: jest.fn(),
    };

    handler = new CreateTrRiskProfileRequestHandler(
      questionRepository,
      submissionRepository,
      portfolioRequestRepository,
      portfolioRepository,
      notificationPort,
      portfolioAccountService,
      trAccessService,
      userRepository,
      logger,
    );
  });

  const setupHappyPath = (
    overrides: {
      hasPendingRequest?: boolean;
      modelPortfolio?: any;
      user?: any;
    } = {},
  ) => {
    trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
    questionRepository.findById
      .mockResolvedValueOnce(defaultQuestions[0])
      .mockResolvedValueOnce(defaultQuestions[1]);
    portfolioAccountService.createAccountForPortfolio.mockResolvedValue(
      TestBuilder.createAccount({ id: 'acc-1' }),
    );
    submissionRepository.create.mockResolvedValue({ id: 'sub-1' });
    submissionRepository.createAnswers.mockResolvedValue(undefined);
    userRepository.findById.mockResolvedValue(
      overrides.user !== undefined
        ? overrides.user
        : TestBuilder.createUser({ id: targetUserId, companyId }),
    );
    portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
      overrides.modelPortfolio !== undefined
        ? overrides.modelPortfolio
        : TestBuilder.createPortfolio({ id: 'model-ptf-1', riskLevel: 'high' }),
    );
    portfolioRequestRepository.hasPendingRequest.mockResolvedValue(
      overrides.hasPendingRequest ?? false,
    );
    portfolioRequestRepository.create.mockResolvedValue(
      TestBuilder.createPortfolioRequest({
        id: 'req-1',
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      }),
    );
    notificationPort.notifyPendingUserConfirmation.mockResolvedValue(undefined);
  };

  describe('execute', () => {
    it('should create risk profile request successfully', async () => {
      setupHappyPath();

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        defaultAnswers,
        'tr-user',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(CreateTrRiskProfileRequestResult);
      expect(result.requestId).toBe('req-1');
      expect(result.submissionId).toBe('sub-1');
      expect(result.targetUserId).toBe(targetUserId);
      expect(result.status).toBe(
        AccountRequestStatus.PENDING_USER_CONFIRMATION,
      );
      expect(trAccessService.validateTrManagesClient).toHaveBeenCalledWith(
        trUserId,
        targetUserId,
      );
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'acc-1',
          requesterId: trUserId,
          requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
          status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
        }),
      );
    });

    it('should throw when TR does not manage client', async () => {
      trAccessService.validateTrManagesClient.mockRejectedValue(
        new ForbiddenException(
          "You do not have permission to access this client's data",
        ),
      );

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        defaultAnswers,
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw QuestionNotFoundError when question not found', async () => {
      trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
      questionRepository.findById.mockResolvedValue(null);

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        [{ questionId: 'non-existent', answer: 'value' }],
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
    });

    it('should throw InvalidAnswerError when answer value is invalid', async () => {
      trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
      questionRepository.findById.mockResolvedValue(defaultQuestions[0]);

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        [{ questionId: 'q-1', answer: 'invalid-value' }],
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAnswerError,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      setupHappyPath({ hasPendingRequest: true });

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        defaultAnswers,
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should throw when no model portfolio found', async () => {
      setupHappyPath({ modelPortfolio: null });

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        defaultAnswers,
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `No model portfolio found for company ${companyId}`,
      );
    });

    it('should throw when user not found', async () => {
      setupHappyPath({ user: null });

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        defaultAnswers,
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `User ${targetUserId} not found`,
      );
    });

    it('should continue when notification fails', async () => {
      setupHappyPath();
      notificationPort.notifyPendingUserConfirmation.mockRejectedValue(
        new Error('Notification service unavailable'),
      );

      const command = new CreateTrRiskProfileRequestCommand(
        trUserId,
        targetUserId,
        defaultAnswers,
        'tr-user',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(CreateTrRiskProfileRequestResult);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({ requestId: 'req-1' }),
        'Failed to send notification, continuing',
      );
    });
  });
});

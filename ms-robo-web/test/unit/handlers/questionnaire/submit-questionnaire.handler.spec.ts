import { SubmitQuestionnaireHandler } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.handler';
import { SubmitQuestionnaireCommand } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.command';
import {
  QuestionNotFoundError,
  InvalidAnswerError,
  MaxAccountsPerUserError,
  DuplicateRiskLevelError,
} from '@core/domain/questionnaire/errors';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import {
  InvestmentPurpose,
  GoalWithdrawalMethod,
} from '@persistence/entities/enums/goal.enum';

describe('SubmitQuestionnaireHandler', () => {
  let handler: SubmitQuestionnaireHandler;
  let questionRepository: any;
  let submissionRepository: any;
  let accountRepository: any;
  let agentRepository: any;
  let branchRepository: any;
  let portfolioRepository: any;
  let goalRepository: any;
  let portfolioAccountService: any;
  let dataSource: any;
  let logger: any;

  const mockQuestion = {
    id: 'q-1',
    name: 'Age Group',
    answerType: 'SINGLE_CHOICE',
    answerOptions: [
      { value: 'A', score: 10 },
      { value: 'B', score: 20 },
      { value: 'C', score: 30 },
    ],
  };

  const mockSubmission = {
    id: 'sub-123',
    userId: 'user-123',
    questionGoal: 'GENERAL',
    answerDate: new Date(),
  };

  const mockAccount = {
    id: 'ACC-00000001',
    agentId: 'agent-1',
    name: 'John Doe',
    status: 'active',
  };

  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
  };

  beforeEach(() => {
    questionRepository = {
      findById: jest.fn(),
    };

    submissionRepository = {
      create: jest.fn(),
      createAnswers: jest.fn(),
      update: jest.fn(),
      findByUserAndGoal: jest.fn().mockResolvedValue([]),
    };

    agentRepository = {
      findById: jest.fn(),
      findByBranch: jest.fn(),
    };

    branchRepository = {
      findById: jest.fn(),
      findByCompany: jest.fn(),
    };

    portfolioRepository = {
      create: jest.fn(),
      countByUserId: jest.fn(),
      findModelPortfolioByCompanyAndRiskLevel: jest.fn(),
    };

    goalRepository = {
      create: jest.fn(),
    };

    accountRepository = {
      create: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
    };

    portfolioAccountService = {
      createAccountForPortfolio: jest.fn().mockResolvedValue(mockAccount),
      copyPortfolioDetailsFromModel: jest.fn().mockResolvedValue(undefined),
      getDefaultAgentForCompany: jest.fn(),
    };

    dataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    logger = {
      setContext: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    handler = new SubmitQuestionnaireHandler(
      questionRepository,
      submissionRepository,
      agentRepository,
      branchRepository,
      portfolioRepository,
      goalRepository,
      accountRepository,
      portfolioAccountService,
      dataSource,
      logger,
    );
  });

  describe('execute - GENERAL questionnaire', () => {
    it('should create submission for general questionnaire', async () => {
      const command = new SubmitQuestionnaireCommand('user-123', 'GENERAL', [
        { questionId: 'q-1', answer: 'A' },
      ]);

      questionRepository.findById.mockResolvedValue(mockQuestion);
      submissionRepository.create.mockResolvedValue(mockSubmission);
      submissionRepository.createAnswers.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.submission).toBeDefined();
      expect(result.submission.id).toBe('sub-123');
      expect(result.riskProfile).toBeNull();
      expect(submissionRepository.create).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });
  });

  describe('execute - question validation', () => {
    it('should throw error when question not found', async () => {
      const command = new SubmitQuestionnaireCommand('user-123', 'GENERAL', [
        { questionId: 'q-nonexistent', answer: 'A' },
      ]);

      questionRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
      expect(submissionRepository.create).not.toHaveBeenCalled();
    });

    it('should throw error when answer is invalid', async () => {
      const command = new SubmitQuestionnaireCommand(
        'user-123',
        'GENERAL',
        [{ questionId: 'q-1', answer: 'Z' }], // Invalid answer not in options
      );

      questionRepository.findById.mockResolvedValue(mockQuestion);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAnswerError,
      );
      expect(submissionRepository.create).not.toHaveBeenCalled();
    });

    it('should allow text answer for TEXT type questions', async () => {
      const textQuestion = {
        ...mockQuestion,
        answerType: 'TEXT',
        answerOptions: [],
      };

      const command = new SubmitQuestionnaireCommand('user-123', 'GENERAL', [
        { questionId: 'q-1', answer: 'Any text answer' },
      ]);

      questionRepository.findById.mockResolvedValue(textQuestion);
      submissionRepository.create.mockResolvedValue(mockSubmission);
      submissionRepository.createAnswers.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.submission).toBeDefined();
    });
  });

  describe('execute - account creation delegation', () => {
    it('should delegate account creation to PortfolioAccountService', async () => {
      const command = new SubmitQuestionnaireCommand('user-123', 'GENERAL', [
        { questionId: 'q-1', answer: 'A' },
      ]);

      questionRepository.findById.mockResolvedValue(mockQuestion);
      submissionRepository.create.mockResolvedValue(mockSubmission);
      submissionRepository.createAnswers.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(
        portfolioAccountService.createAccountForPortfolio,
      ).toHaveBeenCalledWith('user-123');
    });
  });

  describe('execute - RISK_PROFILE questionnaire', () => {
    const riskProfileCommand = new SubmitQuestionnaireCommand(
      'user-123',
      'RISK_PROFILE',
      [{ questionId: 'q-1', answer: 'A' }],
      {
        name: 'Retirement 2045',
        investmentPurpose: InvestmentPurpose.RETIREMENT,
        targetAmount: 100000,
        targetYear: 2045,
        withdrawalMethod: GoalWithdrawalMethod.LUMP_SUM,
      },
    );

    it('should throw error when max accounts per user reached', async () => {
      questionRepository.findById.mockResolvedValue(mockQuestion);
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([
        { id: 'acc-1', portfolio: { riskLevel: RiskLevel.LOW } },
        { id: 'acc-2', portfolio: { riskLevel: RiskLevel.MEDIUM } },
        { id: 'acc-3', portfolio: { riskLevel: RiskLevel.HIGH } },
      ]);

      await expect(handler.execute(riskProfileCommand)).rejects.toThrow(
        MaxAccountsPerUserError,
      );
    });

    it('should throw error when duplicate risk level exists', async () => {
      // The answer 'A' with score 10 will calculate to a risk profile
      // that maps to a specific risk level - need to set up accounts
      // that already have that level

      questionRepository.findById.mockResolvedValue({
        ...mockQuestion,
        answerOptions: [
          { value: 'A', score: 50 }, // High score = Conservative = LOW risk
        ],
      });

      // User already has an account with LOW risk level
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([
        { id: 'acc-1', portfolio: { riskLevel: RiskLevel.LOW } },
      ]);

      await expect(handler.execute(riskProfileCommand)).rejects.toThrow(
        DuplicateRiskLevelError,
      );
    });

    it('should create portfolio for risk profile questionnaire', async () => {
      // Set up question with score that gives MEDIUM risk
      questionRepository.findById.mockResolvedValue({
        ...mockQuestion,
        answerOptions: [
          { value: 'A', score: 35 }, // 35 = Balanced = MEDIUM risk
        ],
      });

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);
      agentRepository.findById.mockResolvedValue({
        id: 'agent-1',
        branchId: 'branch-1',
      });
      branchRepository.findById.mockResolvedValue({
        id: 'branch-1',
        companyId: 'company-1',
      });
      submissionRepository.create.mockResolvedValue({
        ...mockSubmission,
        questionGoal: 'RISK_PROFILE',
      });
      submissionRepository.createAnswers.mockResolvedValue(undefined);
      portfolioRepository.countByUserId.mockResolvedValue(0);
      portfolioRepository.create.mockResolvedValue({
        id: 'portfolio-1',
        riskLevel: RiskLevel.MEDIUM,
      });
      submissionRepository.update.mockResolvedValue(undefined);
      goalRepository.create.mockResolvedValue(undefined);

      const result = await handler.execute(riskProfileCommand);

      expect(result.submission).toBeDefined();
      expect(result.riskProfile).toBeDefined();
      expect(result.portfolio).toBeDefined();
      expect(portfolioRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-123',
          status: 'draft',
          isPrimary: true,
        }),
      );
      expect(goalRepository.create).toHaveBeenCalled();
      expect(
        portfolioAccountService.copyPortfolioDetailsFromModel,
      ).toHaveBeenCalled();
    });
  });

  describe('execute - transaction handling', () => {
    it('should rollback transaction on error', async () => {
      const command = new SubmitQuestionnaireCommand('user-123', 'GENERAL', [
        { questionId: 'q-1', answer: 'A' },
      ]);

      questionRepository.findById.mockResolvedValue(mockQuestion);
      submissionRepository.create.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(handler.execute(command)).rejects.toThrow('Database error');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('execute - multiple answers', () => {
    it('should validate and process multiple answers', async () => {
      const question2 = {
        id: 'q-2',
        name: 'Income Level',
        answerType: 'SINGLE_CHOICE',
        answerOptions: [
          { value: 'X', score: 5 },
          { value: 'Y', score: 15 },
        ],
      };

      const command = new SubmitQuestionnaireCommand('user-123', 'GENERAL', [
        { questionId: 'q-1', answer: 'A' },
        { questionId: 'q-2', answer: 'X' },
      ]);

      questionRepository.findById
        .mockResolvedValueOnce(mockQuestion)
        .mockResolvedValueOnce(question2);
      submissionRepository.create.mockResolvedValue(mockSubmission);
      submissionRepository.createAnswers.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.submission).toBeDefined();
      expect(submissionRepository.createAnswers).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ questionId: 'q-1', answer: 'A' }),
          expect.objectContaining({ questionId: 'q-2', answer: 'X' }),
        ]),
      );
    });
  });
});

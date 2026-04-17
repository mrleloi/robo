import { SubmitQuestionnaireHandler } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.handler';
import { SubmitQuestionnaireCommand } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.command';
import { SubmitQuestionnaireResult } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.result';
import {
  QuestionNotFoundError,
  InvalidAnswerError,
  MaxApprovedPortfoliosReachedError,
  NoDefaultAccountGroupError,
  NoAgentForCompanyError,
  MaxAccountsPerUserError,
  DuplicateRiskLevelError,
} from '@core/domain/questionnaire/errors';
import {
  UserNotFoundError,
  NoBranchForCompanyError,
} from '@core/domain/identity/errors/identity.errors';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { EntityStatus } from '@persistence/entities';
import {
  InvestmentPurpose,
  GoalWithdrawalMethod,
} from '@persistence/entities/enums/goal.enum';
import { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import {
  createMockQuestionRepository,
  createMockSubmissionRepository,
  createMockLogger,
  createMockQueryRunner,
  createMockDataSource,
} from '@test/helpers';
import type { DataSource, QueryRunner } from 'typeorm';
import type { PinoLogger } from 'nestjs-pino';

describe('SubmitQuestionnaireHandler', () => {
  let handler: SubmitQuestionnaireHandler;
  let questionRepository: jest.Mocked<QuestionRepositoryPort>;
  let submissionRepository: jest.Mocked<SubmissionRepositoryPort>;
  let accountRepository: jest.Mocked<any>;
  let agentRepository: jest.Mocked<any>;
  let branchRepository: jest.Mocked<any>;
  let portfolioRepository: jest.Mocked<any>;
  let portfolioDetailRepository: jest.Mocked<any>;
  let goalRepository: jest.Mocked<any>;
  let userRepository: jest.Mocked<any>;
  let clientRepository: jest.Mocked<any>;
  let idGenerator: jest.Mocked<any>;
  let accountGroupRepository: jest.Mocked<any>;
  let clientAccountRepository: jest.Mocked<any>;
  let roleRepository: jest.Mocked<any>;
  let dataSource: jest.Mocked<DataSource>;
  let logger: jest.Mocked<PinoLogger>;
  let queryRunner: jest.Mocked<QueryRunner>;

  const mockQuestion = {
    id: 'QST-00000001',
    name: 'Risk Question',
    displayName: 'Risk Question',
    questionDetail: 'How much risk?',
    answerType: 'SINGLE_CHOICE',
    answerOptions: [
      { value: 'low', label: 'Low', score: 1 },
      { value: 'medium', label: 'Medium', score: 3 },
      { value: 'high', label: 'High', score: 5 },
    ],
  };

  const mockSubmission = {
    id: 'SUB-00000001',
    userId: 'USR-00000001',
    accountId: 'ACC-00000001',
    questionGoal: 'RISK_PROFILE',
    answerDate: new Date(),
    portfolioId: null,
  };

  const mockUser = {
    user: {
      id: 'USR-00000001',
      username: 'testuser',
      firstName: 'John',
      lastName: 'Doe',
      roleId: 'ROL-00000001',
      companyId: 'CMP-00000001',
    },
    agent: null,
  };

  const mockRole = {
    id: 'ROL-00000001',
    userType: 'Client',
  };

  const mockAccountGroup = {
    id: 'AGR-00000001',
    name: 'Default Group',
  };

  const mockAgent = {
    id: 'AGT-00000001',
    branchId: 'BRN-00000001',
  };

  const mockBranch = {
    id: 'BRN-00000001',
    companyId: 'CMP-00000001',
  };

  const mockAccount = {
    id: 'ACC-00000001',
    agentId: 'AGT-00000001',
    name: 'Test Account',
    status: EntityStatus.ACTIVE,
  };

  const mockPortfolio = {
    id: 'PTF-00000001',
    companyId: 'CMP-00000001',
    riskLevel: RiskLevel.MEDIUM,
    name: 'Portfolio',
  };

  beforeEach(() => {
    // Initialize mocks
    questionRepository = createMockQuestionRepository();

    submissionRepository = createMockSubmissionRepository();

    accountRepository = {
      findByUserIdWithPortfolios: jest.fn(),
      create: jest.fn(),
    } as jest.Mocked<any>;

    agentRepository = {
      findById: jest.fn(),
      findByBranch: jest.fn(),
    } as jest.Mocked<any>;

    branchRepository = {
      findById: jest.fn(),
      findByCompany: jest.fn(),
    } as jest.Mocked<any>;

    portfolioRepository = {
      countByUserId: jest.fn(),
      create: jest.fn(),
      findModelPortfolioByCompanyAndRiskLevel: jest.fn(),
    } as jest.Mocked<any>;

    portfolioDetailRepository = {
      bulkCreate: jest.fn(),
    } as jest.Mocked<any>;

    goalRepository = {
      create: jest.fn(),
    } as jest.Mocked<any>;

    userRepository = {
      findByIdWithRelations: jest.fn(),
    } as jest.Mocked<any>;

    clientRepository = {
      findByUser: jest.fn(),
    } as jest.Mocked<any>;

    idGenerator = {
      generate: jest.fn(),
    } as jest.Mocked<any>;

    accountGroupRepository = {
      findDefault: jest.fn(),
    } as jest.Mocked<any>;

    clientAccountRepository = {
      create: jest.fn(),
    } as jest.Mocked<any>;

    roleRepository = {
      findById: jest.fn(),
    } as jest.Mocked<any>;

    queryRunner = createMockQueryRunner();

    dataSource = createMockDataSource(queryRunner);

    logger = createMockLogger() as unknown as jest.Mocked<PinoLogger>;

    handler = new SubmitQuestionnaireHandler(
      questionRepository,
      submissionRepository,
      accountRepository,
      agentRepository,
      branchRepository,
      portfolioRepository,
      portfolioDetailRepository,
      goalRepository,
      userRepository,
      clientRepository,
      idGenerator,
      accountGroupRepository,
      clientAccountRepository,
      roleRepository,
      dataSource,
      logger,
    );
  });

  describe('execute', () => {
    it('should submit questionnaire successfully for non-RISK_PROFILE goal', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
      roleRepository.findById.mockResolvedValue(mockRole);
      accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
      branchRepository.findByCompany.mockResolvedValue([mockBranch]);
      agentRepository.findByBranch.mockResolvedValue([mockAgent]);
      idGenerator.generate.mockResolvedValue('ACC-00000001');
      accountRepository.create.mockResolvedValue(mockAccount);
      clientRepository.findByUser.mockResolvedValue({ id: 'CLI-00000001' });
      clientAccountRepository.create.mockResolvedValue({});
      submissionRepository.create.mockResolvedValue(mockSubmission as any);
      submissionRepository.createAnswers.mockResolvedValue([]);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(SubmitQuestionnaireResult);
      expect(result.submission).toBeDefined();
      expect(result.riskProfile).toBeNull();
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('should throw QuestionNotFoundError when question does not exist', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-99999999', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
    });

    it('should throw InvalidAnswerError when answer is not in options', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'invalid_answer' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAnswerError,
      );
    });

    it('should allow TEXT type answers without validation', async () => {
      // Arrange
      const textQuestion = {
        ...mockQuestion,
        answerType: 'TEXT',
        answerOptions: [{ value: 'a', label: 'A', score: 1 }],
      };

      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'any free text' }],
      );

      questionRepository.findById.mockResolvedValue(textQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
      roleRepository.findById.mockResolvedValue(mockRole);
      accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
      branchRepository.findByCompany.mockResolvedValue([mockBranch]);
      agentRepository.findByBranch.mockResolvedValue([mockAgent]);
      idGenerator.generate.mockResolvedValue('ACC-00000001');
      accountRepository.create.mockResolvedValue(mockAccount);
      clientRepository.findByUser.mockResolvedValue({ id: 'CLI-00000001' });
      clientAccountRepository.create.mockResolvedValue({});
      submissionRepository.create.mockResolvedValue(mockSubmission as any);
      submissionRepository.createAnswers.mockResolvedValue([]);

      // Act & Assert - should not throw
      await expect(handler.execute(command)).resolves.toBeDefined();
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-99999999',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw NoDefaultAccountGroupError when no default account group', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
      roleRepository.findById.mockResolvedValue(mockRole);
      accountGroupRepository.findDefault.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        NoDefaultAccountGroupError,
      );
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw NoBranchForCompanyError when no branches for company', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
      roleRepository.findById.mockResolvedValue(mockRole);
      accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
      branchRepository.findByCompany.mockResolvedValue([]);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        NoBranchForCompanyError,
      );
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw NoAgentForCompanyError when no agents for branch', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
      roleRepository.findById.mockResolvedValue(mockRole);
      accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
      branchRepository.findByCompany.mockResolvedValue([mockBranch]);
      agentRepository.findByBranch.mockResolvedValue([]);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        NoAgentForCompanyError,
      );
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should rollback transaction on error', async () => {
      // Arrange
      const command = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'GENERAL',
        [{ questionId: 'QST-00000001', answer: 'low' }],
      );

      questionRepository.findById.mockResolvedValue(mockQuestion as any);
      userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
      roleRepository.findById.mockResolvedValue(mockRole);
      accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
      branchRepository.findByCompany.mockResolvedValue([mockBranch]);
      agentRepository.findByBranch.mockResolvedValue([mockAgent]);
      idGenerator.generate.mockResolvedValue('ACC-00000001');
      accountRepository.create.mockRejectedValue(new Error('DB Error'));

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow('DB Error');
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    describe('RISK_PROFILE questionnaire', () => {
      const riskProfileCommand = new SubmitQuestionnaireCommand(
        'USR-00000001',
        'RISK_PROFILE',
        [{ questionId: 'QST-00000001', answer: 'low' }],
        {
          name: 'My Goal',
          investmentPurpose: InvestmentPurpose.RETIREMENT,
          targetAmount: 100000,
          targetYear: 2045,
          withdrawalMethod: GoalWithdrawalMethod.LUMP_SUM,
        },
      );

      it('should throw MaxAccountsPerUserError when user has 3 portfolios', async () => {
        // Arrange
        const accountsWithPortfolios = [
          { portfolio: { riskLevel: RiskLevel.HIGH } },
          { portfolio: { riskLevel: RiskLevel.MEDIUM } },
          { portfolio: { riskLevel: RiskLevel.LOW } },
        ];

        questionRepository.findById.mockResolvedValue(mockQuestion as any);
        accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
          accountsWithPortfolios,
        );

        // Act & Assert
        await expect(handler.execute(riskProfileCommand)).rejects.toThrow(
          MaxAccountsPerUserError,
        );
      });

      it('should throw DuplicateRiskLevelError when user already has same risk level', async () => {
        // Arrange - Low score = Aggressive = HIGH risk level
        const lowScoreQuestion = {
          ...mockQuestion,
          answerOptions: [{ value: 'low', label: 'Low', score: 10 }], // Score <= 30 = Aggressive
        };

        const existingAccounts = [
          { portfolio: { riskLevel: RiskLevel.HIGH } }, // User already has HIGH risk
        ];

        questionRepository.findById.mockResolvedValue(lowScoreQuestion as any);
        accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
          existingAccounts,
        );

        // Act & Assert
        await expect(handler.execute(riskProfileCommand)).rejects.toThrow(
          DuplicateRiskLevelError,
        );
      });

      it('should throw MaxApprovedPortfoliosReachedError when portfolio count exceeds limit', async () => {
        // Arrange - High score = Conservative = LOW risk level
        const highScoreQuestion = {
          ...mockQuestion,
          answerOptions: [{ value: 'low', label: 'Low', score: 50 }], // Score > 47 = Conservative
        };

        questionRepository.findById.mockResolvedValue(highScoreQuestion as any);
        accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);
        userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
        roleRepository.findById.mockResolvedValue(mockRole);
        accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
        branchRepository.findByCompany.mockResolvedValue([mockBranch]);
        agentRepository.findByBranch.mockResolvedValue([mockAgent]);
        idGenerator.generate.mockResolvedValue('ACC-00000001');
        accountRepository.create.mockResolvedValue(mockAccount);
        clientRepository.findByUser.mockResolvedValue({ id: 'CLI-00000001' });
        clientAccountRepository.create.mockResolvedValue({});
        submissionRepository.create.mockResolvedValue(mockSubmission as any);
        submissionRepository.createAnswers.mockResolvedValue([]);
        agentRepository.findById.mockResolvedValue(mockAgent);
        branchRepository.findById.mockResolvedValue(mockBranch);
        portfolioRepository.countByUserId.mockResolvedValue(3);

        // Act & Assert
        await expect(handler.execute(riskProfileCommand)).rejects.toThrow(
          MaxApprovedPortfoliosReachedError,
        );
        expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      });

      it('should create portfolio and goal for RISK_PROFILE submission', async () => {
        // Arrange - High score = Conservative = LOW risk level
        const highScoreQuestion = {
          ...mockQuestion,
          answerOptions: [{ value: 'low', label: 'Low', score: 50 }],
        };

        const modelPortfolio = {
          id: 'TPL-00000001',
          details: [
            {
              lineId: 1,
              name: 'Bond',
              instrumentId: 'INS-00000001',
              assetClass: 'bond',
              market: 'sgx',
              weightage: 100,
            },
          ],
        };

        questionRepository.findById.mockResolvedValue(highScoreQuestion as any);
        accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);
        userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
        roleRepository.findById.mockResolvedValue(mockRole);
        accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
        branchRepository.findByCompany.mockResolvedValue([mockBranch]);
        agentRepository.findByBranch.mockResolvedValue([mockAgent]);
        idGenerator.generate.mockResolvedValue('ACC-00000001');
        accountRepository.create.mockResolvedValue(mockAccount);
        clientRepository.findByUser.mockResolvedValue({ id: 'CLI-00000001' });
        clientAccountRepository.create.mockResolvedValue({});
        submissionRepository.create.mockResolvedValue(mockSubmission as any);
        submissionRepository.createAnswers.mockResolvedValue([]);
        agentRepository.findById.mockResolvedValue(mockAgent);
        branchRepository.findById.mockResolvedValue(mockBranch);
        portfolioRepository.countByUserId.mockResolvedValue(0);
        portfolioRepository.create.mockResolvedValue(mockPortfolio);
        portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
          modelPortfolio,
        );
        portfolioDetailRepository.bulkCreate.mockResolvedValue([]);
        goalRepository.create.mockResolvedValue({});
        submissionRepository.update.mockResolvedValue(mockSubmission as any);

        // Act
        const result = await handler.execute(riskProfileCommand);

        // Assert
        expect(result.portfolio).toBeDefined();
        expect(result.riskProfile).toBeDefined();
        expect(portfolioRepository.create).toHaveBeenCalled();
        expect(goalRepository.create).toHaveBeenCalled();
        expect(portfolioDetailRepository.bulkCreate).toHaveBeenCalled();
        expect(submissionRepository.update).toHaveBeenCalledWith(
          mockSubmission.id,
          { portfolioId: mockPortfolio.id },
        );
      });

      it('should handle model portfolio not found gracefully', async () => {
        // Arrange
        const highScoreQuestion = {
          ...mockQuestion,
          answerOptions: [{ value: 'low', label: 'Low', score: 50 }],
        };

        questionRepository.findById.mockResolvedValue(highScoreQuestion as any);
        accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);
        userRepository.findByIdWithRelations.mockResolvedValue(mockUser);
        roleRepository.findById.mockResolvedValue(mockRole);
        accountGroupRepository.findDefault.mockResolvedValue(mockAccountGroup);
        branchRepository.findByCompany.mockResolvedValue([mockBranch]);
        agentRepository.findByBranch.mockResolvedValue([mockAgent]);
        idGenerator.generate.mockResolvedValue('ACC-00000001');
        accountRepository.create.mockResolvedValue(mockAccount);
        clientRepository.findByUser.mockResolvedValue({ id: 'CLI-00000001' });
        clientAccountRepository.create.mockResolvedValue({});
        submissionRepository.create.mockResolvedValue(mockSubmission as any);
        submissionRepository.createAnswers.mockResolvedValue([]);
        agentRepository.findById.mockResolvedValue(mockAgent);
        branchRepository.findById.mockResolvedValue(mockBranch);
        portfolioRepository.countByUserId.mockResolvedValue(0);
        portfolioRepository.create.mockResolvedValue(mockPortfolio);
        portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
          null,
        );
        goalRepository.create.mockResolvedValue({});
        submissionRepository.update.mockResolvedValue(mockSubmission as any);

        // Act
        const result = await handler.execute(riskProfileCommand);

        // Assert - should succeed without copying details
        expect(result.portfolio).toBeDefined();
        expect(portfolioDetailRepository.bulkCreate).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalled();
      });
    });
  });
});

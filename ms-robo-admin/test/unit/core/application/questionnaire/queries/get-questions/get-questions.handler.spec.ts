import { GetQuestionsHandler } from '@core/application/questionnaire/queries/get-questions/get-questions.handler';
import { GetQuestionsQuery } from '@core/application/questionnaire/queries/get-questions/get-questions.query';
import { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import { createMockQuestionRepository } from '@test/helpers';

describe('GetQuestionsHandler', () => {
  let handler: GetQuestionsHandler;
  let questionRepository: jest.Mocked<QuestionRepositoryPort>;

  const mockQuestions = [
    {
      id: 'Q-001',
      companyId: 'COMP-001',
      name: 'risk_tolerance',
      displayName: 'Risk Tolerance',
      page: 'PROFILE',
      sequence: 2,
      questionDetail: 'What is your risk tolerance?',
      answerType: 'SINGLE_SELECT',
      answerOptions: [
        { value: 'LOW', label: 'Low' },
        { value: 'HIGH', label: 'High' },
      ],
      children: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'Q-002',
      companyId: 'COMP-001',
      name: 'investment_goal',
      displayName: 'Investment Goal',
      page: 'PROFILE',
      sequence: 1,
      questionDetail: 'What is your investment goal?',
      answerType: 'SINGLE_SELECT',
      answerOptions: [
        { value: 'GROWTH', label: 'Growth' },
        { value: 'INCOME', label: 'Income' },
      ],
      children: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    questionRepository = createMockQuestionRepository();

    handler = new GetQuestionsHandler(questionRepository);
  });

  describe('execute', () => {
    it('should return questions sorted by sequence', async () => {
      // Arrange
      const query = new GetQuestionsQuery('RISK_PROFILE');
      questionRepository.findMainQuestions.mockResolvedValue(
        mockQuestions as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].sequence).toBe(1);
      expect(result[1].sequence).toBe(2);
    });

    it('should map RISK_PROFILE goal to PROFILE page', async () => {
      // Arrange
      const query = new GetQuestionsQuery('RISK_PROFILE');
      questionRepository.findMainQuestions.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith(
        'PROFILE',
      );
    });

    it('should map KYC goal to KYC page', async () => {
      // Arrange
      const query = new GetQuestionsQuery('KYC');
      questionRepository.findMainQuestions.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith('KYC');
    });

    it('should use page filter when provided', async () => {
      // Arrange
      const query = new GetQuestionsQuery('RISK_PROFILE', 'CUSTOM_PAGE');
      questionRepository.findMainQuestions.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith(
        'CUSTOM_PAGE',
      );
    });

    it('should return undefined page filter for unknown goal', async () => {
      // Arrange
      const query = new GetQuestionsQuery('UNKNOWN_GOAL');
      questionRepository.findMainQuestions.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith(
        undefined,
      );
    });

    it('should return empty array when no questions found', async () => {
      // Arrange
      const query = new GetQuestionsQuery('RISK_PROFILE');
      questionRepository.findMainQuestions.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle questions with null sequence', async () => {
      // Arrange
      const questionsWithNullSequence = [
        { ...mockQuestions[0], sequence: null },
        { ...mockQuestions[1], sequence: 5 },
      ];
      const query = new GetQuestionsQuery('RISK_PROFILE');
      questionRepository.findMainQuestions.mockResolvedValue(
        questionsWithNullSequence as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result[0].sequence).toBeNull(); // null treated as 0, sorted first
      expect(result[1].sequence).toBe(5);
    });
  });
});

import { GetQuestionsHandler } from '@core/application/questionnaire/queries/get-questions/get-questions.handler';
import { GetQuestionsQuery } from '@core/application/questionnaire/queries/get-questions/get-questions.query';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('GetQuestionsHandler', () => {
  let handler: GetQuestionsHandler;
  let questionRepository: any;

  beforeEach(() => {
    questionRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findMainQuestions: jest.fn(),
    };
    handler = new GetQuestionsHandler(questionRepository);
  });

  describe('execute', () => {
    it('should return questions for RISK_PROFILE goal', async () => {
      const mockQuestions = [
        { id: 'q-1', name: 'Question 1', sequence: 2 },
        { id: 'q-2', name: 'Question 2', sequence: 1 },
      ];

      questionRepository.findMainQuestions.mockResolvedValue(mockQuestions);

      const query = new GetQuestionsQuery('RISK_PROFILE');
      const result = await handler.execute(query);

      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith(
        'PROFILE',
      );
      expect(result).toHaveLength(2);
      // Should be sorted by sequence
      expect(result[0].sequence).toBe(1);
      expect(result[1].sequence).toBe(2);
    });

    it('should return questions for KYC goal', async () => {
      const mockQuestions = [{ id: 'q-1', name: 'KYC Question', sequence: 1 }];

      questionRepository.findMainQuestions.mockResolvedValue(mockQuestions);

      const query = new GetQuestionsQuery('KYC');
      const result = await handler.execute(query);

      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith('KYC');
      expect(result).toHaveLength(1);
    });

    it('should use page filter when provided', async () => {
      questionRepository.findMainQuestions.mockResolvedValue([]);

      const query = new GetQuestionsQuery('RISK_PROFILE', 'CUSTOM_PAGE');
      await handler.execute(query);

      expect(questionRepository.findMainQuestions).toHaveBeenCalledWith(
        'CUSTOM_PAGE',
      );
    });

    it('should return empty array when no questions found', async () => {
      questionRepository.findMainQuestions.mockResolvedValue([]);

      const query = new GetQuestionsQuery('RISK_PROFILE');
      const result = await handler.execute(query);

      expect(result).toEqual([]);
    });

    it('should sort questions by sequence', async () => {
      const mockQuestions = [
        { id: 'q-1', sequence: 5 },
        { id: 'q-2', sequence: 1 },
        { id: 'q-3', sequence: 3 },
      ];

      questionRepository.findMainQuestions.mockResolvedValue(mockQuestions);

      const query = new GetQuestionsQuery('RISK_PROFILE');
      const result = await handler.execute(query);

      expect(result[0].sequence).toBe(1);
      expect(result[1].sequence).toBe(3);
      expect(result[2].sequence).toBe(5);
    });

    it('should handle questions with null sequence', async () => {
      const mockQuestions = [
        { id: 'q-1', sequence: 2 },
        { id: 'q-2', sequence: null },
      ];

      questionRepository.findMainQuestions.mockResolvedValue(mockQuestions);

      const query = new GetQuestionsQuery('RISK_PROFILE');
      const result = await handler.execute(query);

      // null sequence should be treated as 0
      expect(result[0].sequence).toBeNull();
      expect(result[1].sequence).toBe(2);
    });
  });
});

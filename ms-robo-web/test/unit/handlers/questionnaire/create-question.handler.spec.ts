import { CreateQuestionHandler } from '@core/application/questionnaire/commands/create-question/create-question.handler';
import { CreateQuestionCommand } from '@core/application/questionnaire/commands/create-question/create-question.command';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { DuplicateQuestionNameError } from '@core/domain/questionnaire/errors';

describe('CreateQuestionHandler', () => {
  let handler: CreateQuestionHandler;
  let questionRepository: any;

  beforeEach(() => {
    questionRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      countByName: jest.fn(),
      create: jest.fn(),
    };
    handler = new CreateQuestionHandler(questionRepository);
  });

  describe('execute', () => {
    it('should create question successfully', async () => {
      const createdQuestion = {
        id: 'q-123',
        companyId: 'company-1',
        name: 'Risk Tolerance',
        displayName: 'What is your risk tolerance?',
        page: 'PROFILE',
        sequence: 1,
        questionDetail: 'Select your risk comfort level',
        answerType: 'single_choice',
      };

      questionRepository.countByName.mockResolvedValue(0);
      questionRepository.create.mockResolvedValue(createdQuestion);

      const command = new CreateQuestionCommand(
        'company-1',
        'Risk Tolerance',
        'What is your risk tolerance?',
        'PROFILE',
        1,
        'Select your risk comfort level',
        'single_choice',
      );

      const result = await handler.execute(command);

      expect(questionRepository.countByName).toHaveBeenCalledWith(
        'Risk Tolerance',
      );
      expect(questionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: 'company-1',
          name: 'Risk Tolerance',
          displayName: 'What is your risk tolerance?',
        }),
      );
      expect(result.id).toBe('q-123');
    });

    it('should throw DuplicateQuestionNameError when name already exists', async () => {
      questionRepository.countByName.mockResolvedValue(1);

      const command = new CreateQuestionCommand(
        'company-1',
        'Existing Question',
        'This question exists',
        'PROFILE',
        1,
        'Detail',
        'single_choice',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicateQuestionNameError,
      );
      expect(questionRepository.create).not.toHaveBeenCalled();
    });

    it('should include answer options when provided', async () => {
      const answerOptions = [
        { value: 'A', label: 'Option A', score: 10 },
        { value: 'B', label: 'Option B', score: 20 },
      ];
      const createdQuestion = {
        id: 'q-456',
        answerOptions,
      };

      questionRepository.countByName.mockResolvedValue(0);
      questionRepository.create.mockResolvedValue(createdQuestion);

      const command = new CreateQuestionCommand(
        'company-1',
        'Score Question',
        'Select an option',
        'PROFILE',
        2,
        'This affects your score',
        'single_choice',
        null,
        '1',
        answerOptions,
      );

      await handler.execute(command);

      expect(questionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          answerOptions,
        }),
      );
    });

    it('should include parent ID for sub-questions', async () => {
      const createdQuestion = {
        id: 'sub-q-1',
        parentId: 'parent-q-1',
      };

      questionRepository.countByName.mockResolvedValue(0);
      questionRepository.create.mockResolvedValue(createdQuestion);

      const command = new CreateQuestionCommand(
        'company-1',
        'Sub Question',
        'Follow-up question',
        'PROFILE',
        1,
        'Detail',
        'text',
        null,
        null,
        null,
        'parent-q-1',
      );

      await handler.execute(command);

      expect(questionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          parentId: 'parent-q-1',
        }),
      );
    });
  });
});

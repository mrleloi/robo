import { DeleteQuestionHandler } from '@core/application/questionnaire/commands/delete-question/delete-question.handler';
import { DeleteQuestionCommand } from '@core/application/questionnaire/commands/delete-question/delete-question.command';
import { QuestionNotFoundError } from '@core/domain/questionnaire/errors';

describe('DeleteQuestionHandler', () => {
  let handler: DeleteQuestionHandler;
  let questionRepository: any;

  const mockQuestion = {
    id: 'q-123',
    name: 'risk_tolerance',
    displayName: 'Risk Tolerance',
    description: 'Your risk tolerance level',
    page: 'page1',
    sequence: 1,
    questionNum: 'Q1',
    questionDetail: 'How would you describe your risk tolerance?',
    answerType: 'single',
    answerOptions: [
      { value: 'A', label: 'Conservative', score: 1 },
      { value: 'B', label: 'Moderate', score: 2 },
      { value: 'C', label: 'Aggressive', score: 3 },
    ],
    createdAt: new Date('2025-01-01'),
  };

  beforeEach(() => {
    questionRepository = {
      findById: jest.fn(),
      remove: jest.fn(),
    };

    handler = new DeleteQuestionHandler(questionRepository);
  });

  describe('execute', () => {
    it('should delete question successfully', async () => {
      const command = new DeleteQuestionCommand('q-123');

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.remove.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(questionRepository.findById).toHaveBeenCalledWith('q-123');
      expect(questionRepository.remove).toHaveBeenCalledWith('q-123');
    });

    it('should throw error when question not found', async () => {
      const command = new DeleteQuestionCommand('q-nonexistent');

      questionRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
      expect(questionRepository.remove).not.toHaveBeenCalled();
    });

    it('should call remove with correct question id', async () => {
      const command = new DeleteQuestionCommand('q-456');

      questionRepository.findById.mockResolvedValue({
        ...mockQuestion,
        id: 'q-456',
      });
      questionRepository.remove.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(questionRepository.remove).toHaveBeenCalledWith('q-456');
    });
  });
});

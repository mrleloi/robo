import { DeleteQuestionHandler } from '@core/application/questionnaire/commands/delete-question/delete-question.handler';
import { DeleteQuestionCommand } from '@core/application/questionnaire/commands/delete-question/delete-question.command';
import { QuestionNotFoundError } from '@core/domain/questionnaire/errors';
import { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import { createMockQuestionRepository } from '@test/helpers';

describe('DeleteQuestionHandler', () => {
  let handler: DeleteQuestionHandler;
  let repository: jest.Mocked<QuestionRepositoryPort>;

  const mockQuestion = {
    id: 'QST-00000001',
    companyId: 'CMP-00000001',
    name: 'Risk Tolerance',
    displayName: 'What is your risk tolerance?',
    description: 'Question about risk',
    page: 'page-1',
    sequence: 1,
    questionDetail: 'How much risk are you willing to take?',
    answerType: 'SINGLE_CHOICE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockQuestionRepository();

    handler = new DeleteQuestionHandler(repository);
  });

  describe('execute', () => {
    it('should delete question successfully', async () => {
      // Arrange
      const command = new DeleteQuestionCommand('QST-00000001');

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.remove).toHaveBeenCalledWith('QST-00000001');
    });

    it('should throw QuestionNotFoundError when question does not exist', async () => {
      // Arrange
      const command = new DeleteQuestionCommand('QST-99999999');

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
      expect(repository.remove).not.toHaveBeenCalled();
    });

    it('should verify question exists before deleting', async () => {
      // Arrange
      const command = new DeleteQuestionCommand('QST-00000001');

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.findById).toHaveBeenCalledWith('QST-00000001');
    });

    it('should call remove method once', async () => {
      // Arrange
      const command = new DeleteQuestionCommand('QST-00000001');

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.remove).toHaveBeenCalledTimes(1);
    });
  });
});

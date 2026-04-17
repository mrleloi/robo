import { UpdateQuestionHandler } from '@core/application/questionnaire/commands/update-question/update-question.handler';
import { UpdateQuestionCommand } from '@core/application/questionnaire/commands/update-question/update-question.command';
import { QuestionNotFoundError } from '@core/domain/questionnaire/errors';
import { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import { createMockQuestionRepository } from '@test/helpers';

describe('UpdateQuestionHandler', () => {
  let handler: UpdateQuestionHandler;
  let repository: jest.Mocked<QuestionRepositoryPort>;

  const mockQuestion = {
    id: 'QST-00000001',
    companyId: 'CMP-00000001',
    name: 'Risk Tolerance',
    displayName: 'What is your risk tolerance?',
    description: 'Question about risk',
    page: 'page-1',
    sequence: 1,
    questionNum: '1',
    questionDetail: 'How much risk are you willing to take?',
    answerType: 'SINGLE_CHOICE',
    answerOptions: [
      { value: 'low', label: 'Low risk', score: 1 },
      { value: 'high', label: 'High risk', score: 5 },
    ],
    parentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockQuestionRepository();

    handler = new UpdateQuestionHandler(repository);
  });

  describe('execute', () => {
    it('should update question successfully', async () => {
      // Arrange
      const command = new UpdateQuestionCommand(
        'QST-00000001',
        'Updated Name',
        'Updated Display',
        'Updated Description',
      );

      const updatedQuestion = {
        ...mockQuestion,
        name: 'Updated Name',
        displayName: 'Updated Display',
        description: 'Updated Description',
      };

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue(updatedQuestion as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('Updated Name');
      expect(result.displayName).toBe('Updated Display');
      expect(result.description).toBe('Updated Description');
    });

    it('should throw QuestionNotFoundError when question does not exist', async () => {
      // Arrange
      const command = new UpdateQuestionCommand('QST-99999999', 'New Name');

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw QuestionNotFoundError when update returns null', async () => {
      // Arrange
      const command = new UpdateQuestionCommand('QST-00000001', 'New Name');

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
    });

    it('should verify question exists before updating', async () => {
      // Arrange
      const command = new UpdateQuestionCommand('QST-00000001', 'New Name');

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.findById).toHaveBeenCalledWith('QST-00000001');
    });

    it('should only include defined fields in update payload', async () => {
      // Arrange
      const command = new UpdateQuestionCommand(
        'QST-00000001',
        'New Name',
        undefined,
        undefined,
        'new-page',
      );

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith('QST-00000001', {
        name: 'New Name',
        page: 'new-page',
      });
    });

    it('should update all fields when all provided', async () => {
      // Arrange
      const newAnswerOptions = [
        { value: 'a', label: 'Option A', score: 1 },
        { value: 'b', label: 'Option B', score: 2 },
      ];

      const command = new UpdateQuestionCommand(
        'QST-00000001',
        'New Name',
        'New Display',
        'New Description',
        'new-page',
        5,
        '5',
        'New Detail',
        'MULTIPLE_CHOICE',
        newAnswerOptions,
        'QST-00000000',
      );

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith('QST-00000001', {
        name: 'New Name',
        displayName: 'New Display',
        description: 'New Description',
        page: 'new-page',
        sequence: 5,
        questionNum: '5',
        questionDetail: 'New Detail',
        answerType: 'MULTIPLE_CHOICE',
        answerOptions: newAnswerOptions,
        parentId: 'QST-00000000',
      });
    });

    it('should allow setting description to null', async () => {
      // Arrange
      const command = new UpdateQuestionCommand(
        'QST-00000001',
        undefined,
        undefined,
        null, // Explicitly setting to null
      );

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith('QST-00000001', {
        description: null,
      });
    });

    it('should allow updating sequence number', async () => {
      // Arrange
      const command = new UpdateQuestionCommand(
        'QST-00000001',
        undefined,
        undefined,
        undefined,
        undefined,
        10,
      );

      repository.findById.mockResolvedValue(mockQuestion as any);
      repository.update.mockResolvedValue({
        ...mockQuestion,
        sequence: 10,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith('QST-00000001', {
        sequence: 10,
      });
    });
  });
});

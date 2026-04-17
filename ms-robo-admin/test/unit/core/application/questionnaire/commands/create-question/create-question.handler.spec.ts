import { CreateQuestionHandler } from '@core/application/questionnaire/commands/create-question/create-question.handler';
import { CreateQuestionCommand } from '@core/application/questionnaire/commands/create-question/create-question.command';
import { DuplicateQuestionNameError } from '@core/domain/questionnaire/errors';
import { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import { createMockQuestionRepository } from '@test/helpers';

describe('CreateQuestionHandler', () => {
  let handler: CreateQuestionHandler;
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

    handler = new CreateQuestionHandler(repository);
  });

  describe('execute', () => {
    it('should create question successfully', async () => {
      // Arrange
      const command = new CreateQuestionCommand(
        'CMP-00000001',
        'Risk Tolerance',
        'What is your risk tolerance?',
        'page-1',
        1,
        'How much risk are you willing to take?',
        'SINGLE_CHOICE',
        'Question about risk',
        '1',
        [
          { value: 'low', label: 'Low risk', score: 1 },
          { value: 'high', label: 'High risk', score: 5 },
        ],
        null,
      );

      repository.countByName.mockResolvedValue(0);
      repository.create.mockResolvedValue(mockQuestion as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.name).toBe('Risk Tolerance');
    });

    it('should throw DuplicateQuestionNameError when name already exists', async () => {
      // Arrange
      const command = new CreateQuestionCommand(
        'CMP-00000001',
        'Risk Tolerance',
        'What is your risk tolerance?',
        'page-1',
        1,
        'How much risk are you willing to take?',
        'SINGLE_CHOICE',
      );

      repository.countByName.mockResolvedValue(1);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicateQuestionNameError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should check for duplicate name before creating', async () => {
      // Arrange
      const command = new CreateQuestionCommand(
        'CMP-00000001',
        'Risk Tolerance',
        'What is your risk tolerance?',
        'page-1',
        1,
        'How much risk are you willing to take?',
        'SINGLE_CHOICE',
      );

      repository.countByName.mockResolvedValue(0);
      repository.create.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.countByName).toHaveBeenCalledWith('Risk Tolerance');
    });

    it('should pass all fields to repository create', async () => {
      // Arrange
      const answerOptions = [
        { value: 'low', label: 'Low risk', score: 1 },
        { value: 'high', label: 'High risk', score: 5 },
      ];

      const command = new CreateQuestionCommand(
        'CMP-00000001',
        'Risk Tolerance',
        'What is your risk tolerance?',
        'page-1',
        1,
        'How much risk are you willing to take?',
        'SINGLE_CHOICE',
        'Question about risk',
        '1',
        answerOptions,
        'QST-00000000', // parent
      );

      repository.countByName.mockResolvedValue(0);
      repository.create.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith({
        companyId: 'CMP-00000001',
        name: 'Risk Tolerance',
        displayName: 'What is your risk tolerance?',
        description: 'Question about risk',
        page: 'page-1',
        sequence: 1,
        questionNum: '1',
        questionDetail: 'How much risk are you willing to take?',
        answerType: 'SINGLE_CHOICE',
        answerOptions,
        parentId: 'QST-00000000',
      });
    });

    it('should create question with optional fields as undefined', async () => {
      // Arrange
      const command = new CreateQuestionCommand(
        'CMP-00000001',
        'Simple Question',
        'Simple display',
        'page-1',
        1,
        'Simple detail',
        'TEXT',
        // No optional fields
      );

      repository.countByName.mockResolvedValue(0);
      repository.create.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: 'CMP-00000001',
          name: 'Simple Question',
          description: undefined,
          questionNum: undefined,
          answerOptions: undefined,
          parentId: undefined,
        }),
      );
    });

    it('should create child question with parent ID', async () => {
      // Arrange
      const command = new CreateQuestionCommand(
        'CMP-00000001',
        'Child Question',
        'Child display',
        'page-1',
        2,
        'Child detail',
        'TEXT',
        undefined,
        undefined,
        undefined,
        'QST-00000001', // Parent ID
      );

      repository.countByName.mockResolvedValue(0);
      repository.create.mockResolvedValue(mockQuestion as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          parentId: 'QST-00000001',
        }),
      );
    });
  });
});

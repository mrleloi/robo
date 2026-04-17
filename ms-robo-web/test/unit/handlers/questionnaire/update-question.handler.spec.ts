import { UpdateQuestionHandler } from '@core/application/questionnaire/commands/update-question/update-question.handler';
import { UpdateQuestionCommand } from '@core/application/questionnaire/commands/update-question/update-question.command';
import { QuestionNotFoundError } from '@core/domain/questionnaire/errors';

describe('UpdateQuestionHandler', () => {
  let handler: UpdateQuestionHandler;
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
    updatedAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    questionRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    handler = new UpdateQuestionHandler(questionRepository);
  });

  describe('execute', () => {
    it('should update question with all fields', async () => {
      const newOptions = [
        { value: 'A', label: 'Low', score: 1 },
        { value: 'B', label: 'Medium', score: 2 },
        { value: 'C', label: 'High', score: 3 },
        { value: 'D', label: 'Very High', score: 4 },
      ];

      const command = new UpdateQuestionCommand(
        'q-123',
        'risk_level',
        'Risk Level',
        'Updated description',
        'page2',
        2,
        'Q2',
        'Updated question detail',
        'multi',
        newOptions,
        'parent-123',
      );

      const updatedQuestion = {
        ...mockQuestion,
        name: 'risk_level',
        displayName: 'Risk Level',
        description: 'Updated description',
        page: 'page2',
        sequence: 2,
        questionNum: 'Q2',
        questionDetail: 'Updated question detail',
        answerType: 'multi',
        answerOptions: newOptions,
        parentId: 'parent-123',
      };

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue(updatedQuestion);

      const result = await handler.execute(command);

      expect(result.name).toBe('risk_level');
      expect(result.displayName).toBe('Risk Level');
      expect(result.description).toBe('Updated description');
      expect(result.page).toBe('page2');
      expect(result.sequence).toBe(2);
      expect(questionRepository.update).toHaveBeenCalledWith(
        'q-123',
        expect.objectContaining({
          name: 'risk_level',
          displayName: 'Risk Level',
          description: 'Updated description',
          page: 'page2',
          sequence: 2,
          questionNum: 'Q2',
          questionDetail: 'Updated question detail',
          answerType: 'multi',
          answerOptions: newOptions,
          parentId: 'parent-123',
        }),
      );
    });

    it('should update question with partial fields', async () => {
      const command = new UpdateQuestionCommand('q-123', 'updated_name');

      const updatedQuestion = {
        ...mockQuestion,
        name: 'updated_name',
      };

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue(updatedQuestion);

      const result = await handler.execute(command);

      expect(result.name).toBe('updated_name');
      expect(questionRepository.update).toHaveBeenCalledWith('q-123', {
        name: 'updated_name',
      });
    });

    it('should throw error when question not found during find', async () => {
      const command = new UpdateQuestionCommand('q-nonexistent', 'new_name');

      questionRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
      expect(questionRepository.update).not.toHaveBeenCalled();
    });

    it('should throw error when update returns null', async () => {
      const command = new UpdateQuestionCommand('q-123', 'new_name');

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        QuestionNotFoundError,
      );
    });

    it('should handle null description', async () => {
      const command = new UpdateQuestionCommand(
        'q-123',
        undefined,
        undefined,
        null, // null description
      );

      const updatedQuestion = {
        ...mockQuestion,
        description: null,
      };

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue(updatedQuestion);

      await handler.execute(command);

      expect(questionRepository.update).toHaveBeenCalledWith('q-123', {
        description: null,
      });
    });

    it('should handle null answer options', async () => {
      const command = new UpdateQuestionCommand(
        'q-123',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        null, // null answer options
      );

      const updatedQuestion = {
        ...mockQuestion,
        answerOptions: null,
      };

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue(updatedQuestion);

      await handler.execute(command);

      expect(questionRepository.update).toHaveBeenCalledWith('q-123', {
        answerOptions: null,
      });
    });

    it('should handle null parent id', async () => {
      const command = new UpdateQuestionCommand(
        'q-123',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        null, // null parent id
      );

      const updatedQuestion = {
        ...mockQuestion,
        parentId: null,
      };

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue(updatedQuestion);

      await handler.execute(command);

      expect(questionRepository.update).toHaveBeenCalledWith('q-123', {
        parentId: null,
      });
    });

    it('should only include defined fields in update payload', async () => {
      const command = new UpdateQuestionCommand(
        'q-123',
        undefined, // name - not included
        'Updated Display', // displayName - included
        undefined, // description - not included
        'page3', // page - included
      );

      questionRepository.findById.mockResolvedValue(mockQuestion);
      questionRepository.update.mockResolvedValue({
        ...mockQuestion,
        displayName: 'Updated Display',
        page: 'page3',
      });

      await handler.execute(command);

      expect(questionRepository.update).toHaveBeenCalledWith('q-123', {
        displayName: 'Updated Display',
        page: 'page3',
      });
    });
  });
});

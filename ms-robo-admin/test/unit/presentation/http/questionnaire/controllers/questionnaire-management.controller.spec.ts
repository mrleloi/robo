import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { QuestionnaireManagementController } from '@presentation/http/questionnaire/controllers/questionnaire-management.controller';
import { CreateQuestionCommand } from '@core/application/questionnaire/commands/create-question/create-question.command';
import { UpdateQuestionCommand } from '@core/application/questionnaire/commands/update-question/update-question.command';
import { DeleteQuestionCommand } from '@core/application/questionnaire/commands/delete-question/delete-question.command';
import { GetAllSubmissionsQuery } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.query';
import {
  CreateQuestionDto,
  UpdateQuestionDto,
  QuerySubmissionsDto,
} from '@presentation/http/questionnaire/dto';
import { setupControllerTest } from '@test/helpers';

describe('QuestionnaireManagementController', () => {
  let controller: QuestionnaireManagementController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockQuestion = {
    id: 'QST-00000001',
    companyId: 'CMP-00000001',
    name: 'RISK_Q1',
    displayName: 'Risk Question 1',
    description: 'Test question',
    page: 'PROFILE',
    sequence: 1,
    questionNum: '1',
    questionDetail: 'What is your risk tolerance?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'Low', score: 1 },
      { label: 'B', value: 'Medium', score: 2 },
      { label: 'C', value: 'High', score: 3 },
    ],
    parentId: null,
    parent: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    createdBy: 'system',
    createdIp: '127.0.0.1',
    updatedBy: null,
    updatedIp: null,
  };

  const mockSubmission = {
    id: 'SUB-00000001',
    userId: 'USR-00000001',
    questionGoal: 'RISK_PROFILE',
    portfolioId: null,
    portfolio: null,
    answerDate: new Date(),
    answers: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    createdBy: 'USR-00000001',
    createdIp: '127.0.0.1',
    updatedBy: null,
    updatedIp: null,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(QuestionnaireManagementController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllSubmissions', () => {
    it('should return submissions for a question goal', async () => {
      const query: QuerySubmissionsDto = {};

      queryBus.execute.mockResolvedValue([mockSubmission]);

      const result = await controller.getAllSubmissions('RISK_PROFILE', query);

      expect(result).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAllSubmissionsQuery('RISK_PROFILE', { page: 1, limit: 10 }),
      );
    });

    it('should support pagination', async () => {
      const query: QuerySubmissionsDto = {
        page: 2,
        limit: 20,
      };

      queryBus.execute.mockResolvedValue([]);

      await controller.getAllSubmissions('RISK_PROFILE', query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAllSubmissionsQuery('RISK_PROFILE', { page: 2, limit: 20 }),
      );
    });
  });

  describe('createQuestion', () => {
    it('should create question successfully', async () => {
      const dto: CreateQuestionDto = {
        companyId: 'CMP-00000001',
        name: 'RISK_Q1',
        displayName: 'Risk Question 1',
        page: 'PROFILE',
        sequence: 1,
        questionDetail: 'What is your risk tolerance?',
        answerType: 'SINGLE',
        answerOptions: [
          { label: 'A', value: 'Low', score: 1 },
          { label: 'B', value: 'Medium', score: 2 },
          { label: 'C', value: 'High', score: 3 },
        ],
      };

      commandBus.execute.mockResolvedValue(mockQuestion);

      const result = await controller.createQuestion(dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateQuestionCommand(
          dto.companyId,
          dto.name,
          dto.displayName,
          dto.page,
          dto.sequence,
          dto.questionDetail,
          dto.answerType,
          undefined,
          undefined,
          dto.answerOptions,
          undefined,
        ),
      );
    });

    it('should create question with all optional fields', async () => {
      const dto: CreateQuestionDto = {
        companyId: 'CMP-00000001',
        name: 'RISK_Q1',
        displayName: 'Risk Question 1',
        page: 'PROFILE',
        sequence: 1,
        questionDetail: 'What is your risk tolerance?',
        answerType: 'SINGLE',
        description: 'Test description',
        questionNum: '1',
        answerOptions: [{ label: 'A', value: 'Low', score: 1 }],
        parentId: 'QST-00000000',
      };

      commandBus.execute.mockResolvedValue(mockQuestion);

      await controller.createQuestion(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateQuestionCommand),
      );
    });

    it('should propagate validation errors', async () => {
      const dto: CreateQuestionDto = {
        companyId: 'CMP-00000001',
        name: 'DUPLICATE_NAME',
        displayName: 'Duplicate',
        page: 'PROFILE',
        sequence: 1,
        questionDetail: 'Test',
        answerType: 'SINGLE',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Question name already exists'),
      );

      await expect(controller.createQuestion(dto)).rejects.toThrow(
        'Question name already exists',
      );
    });
  });

  describe('updateQuestion', () => {
    it('should update question successfully', async () => {
      const dto: UpdateQuestionDto = {
        displayName: 'Updated Display Name',
        description: 'Updated description',
      };

      commandBus.execute.mockResolvedValue({
        ...mockQuestion,
        displayName: 'Updated Display Name',
      });

      const result = await controller.updateQuestion('QST-00000001', dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateQuestionCommand(
          'QST-00000001',
          undefined,
          'Updated Display Name',
          'Updated description',
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
        ),
      );
    });

    it('should propagate not found errors', async () => {
      const dto: UpdateQuestionDto = {
        displayName: 'New Name',
      };

      commandBus.execute.mockRejectedValue(new Error('Question not found'));

      await expect(
        controller.updateQuestion('QST-99999999', dto),
      ).rejects.toThrow('Question not found');
    });
  });

  describe('deleteQuestion', () => {
    it('should delete question successfully', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      await controller.deleteQuestion('QST-00000001');

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeleteQuestionCommand('QST-00000001'),
      );
    });

    it('should propagate not found errors', async () => {
      commandBus.execute.mockRejectedValue(new Error('Question not found'));

      await expect(controller.deleteQuestion('QST-99999999')).rejects.toThrow(
        'Question not found',
      );
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { QuestionnaireController } from '@presentation/http/questionnaire/controllers/questionnaire.controller';
import { GetQuestionsQuery } from '@core/application/questionnaire/queries/get-questions/get-questions.query';
import { GetSubmissionsQuery } from '@core/application/questionnaire/queries/get-submissions/get-submissions.query';
import { GetSubmissionByIdQuery } from '@core/application/questionnaire/queries/get-submission-by-id/get-submission-by-id.query';
import { SubmitQuestionnaireCommand } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.command';

describe('QuestionnaireController', () => {
  let controller: QuestionnaireController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionnaireController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
      ],
    }).compile();

    controller = module.get<QuestionnaireController>(QuestionnaireController);
  });

  describe('getQuestions', () => {
    it('should execute GetQuestionsQuery with question goal', async () => {
      const questionGoal = 'RISK_PROFILE';
      const mockQuestions = [
        {
          id: 'q-1',
          name: 'Question 1',
          displayName: 'What is your risk tolerance?',
          sequence: 1,
          answerOptions: [],
        },
        {
          id: 'q-2',
          name: 'Question 2',
          displayName: 'Investment horizon?',
          sequence: 2,
          answerOptions: [],
        },
      ];

      queryBus.execute.mockResolvedValue(mockQuestions);

      const result = await controller.getQuestions(questionGoal);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetQuestionsQuery(questionGoal),
      );
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no questions', async () => {
      queryBus.execute.mockResolvedValue([]);

      const result = await controller.getQuestions('KYC');

      expect(result).toEqual([]);
    });
  });

  describe('submitQuestionnaire', () => {
    it('should execute SubmitQuestionnaireCommand with answers', async () => {
      const questionGoal = 'RISK_PROFILE';
      const userId = 'user-123';
      const dto = {
        answers: [
          { questionId: 'q-1', answer: 'High' },
          { questionId: 'q-2', answer: '5-10 years' },
        ],
        goalSetup: undefined,
      } as any;
      const mockResult = {
        submission: {
          id: 'sub-1',
          userId,
          questionGoal,
          answerDate: new Date(),
          answers: dto.answers,
        },
        riskProfile: { type: 'AGGRESSIVE', score: 85 },
        portfolio: { id: 'ptf-1', name: 'Growth Portfolio' },
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId } };
      const result = await controller.submitQuestionnaire(
        questionGoal,
        dto,
        request,
      );

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(SubmitQuestionnaireCommand),
      );
      expect(result).toBeDefined();
    });

    it('should pass correct command parameters', async () => {
      const questionGoal = 'RISK_PROFILE';
      const userId = 'user-456';
      const dto = {
        answers: [{ questionId: 'q-1', answer: 'Medium' }],
        goalSetup: undefined,
      } as any;
      const mockResult = {
        submission: { id: 'sub-2' },
        riskProfile: null,
        portfolio: null,
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId } };
      await controller.submitQuestionnaire(questionGoal, dto, request);

      const command = commandBus.execute.mock
        .calls[0][0] as SubmitQuestionnaireCommand;
      expect(command.userId).toBe(userId);
      expect(command.questionGoal).toBe(questionGoal);
      expect(command.answers).toEqual([
        { questionId: 'q-1', answer: 'Medium' },
      ]);
    });
  });

  describe('getSubmissions', () => {
    it('should execute GetSubmissionsQuery with user ID and pagination', async () => {
      const questionGoal = 'RISK_PROFILE';
      const userId = 'user-123';
      const query = { page: 1, limit: 10 };
      const mockSubmissions = [
        {
          id: 'sub-1',
          userId,
          questionGoal,
          answerDate: new Date(),
          answers: [],
        },
      ];

      queryBus.execute.mockResolvedValue(mockSubmissions);

      const request = { user: { id: userId } };
      const result = await controller.getSubmissions(
        questionGoal,
        query,
        request,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetSubmissionsQuery(userId, questionGoal, { page: 1, limit: 10 }),
      );
      expect(result).toHaveLength(1);
    });

    it('should use default pagination when not provided', async () => {
      const questionGoal = 'RISK_PROFILE';
      const userId = 'user-123';
      const query = {};

      queryBus.execute.mockResolvedValue([]);

      const request = { user: { id: userId } };
      await controller.getSubmissions(questionGoal, query, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetSubmissionsQuery(userId, questionGoal, { page: 1, limit: 10 }),
      );
    });
  });

  describe('getSubmissionById', () => {
    it('should execute GetSubmissionByIdQuery with correct parameters', async () => {
      const questionGoal = 'RISK_PROFILE';
      const submissionId = 'sub-123';
      const userId = 'user-123';
      const userRoleId = 'role-1';
      const mockSubmission = {
        id: submissionId,
        userId,
        questionGoal,
        answerDate: new Date(),
        answers: [],
      };

      queryBus.execute.mockResolvedValue(mockSubmission);

      const request = { user: { id: userId, roleId: userRoleId } };
      const result = await controller.getSubmissionById(
        questionGoal,
        submissionId,
        request,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetSubmissionByIdQuery(submissionId, userId, userRoleId),
      );
      expect(result).toBeDefined();
    });
  });
});

import { GetAllSubmissionsHandler } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.handler';
import { GetAllSubmissionsQuery } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.query';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import { createMockSubmissionRepository } from '@test/helpers';

describe('GetAllSubmissionsHandler', () => {
  let handler: GetAllSubmissionsHandler;
  let submissionRepository: jest.Mocked<SubmissionRepositoryPort>;

  const mockSubmissions = [
    {
      id: 'SUB-001',
      userId: 'USR-001',
      accountId: 'ACC-001',
      questionGoal: 'RISK_PROFILE',
      answerDate: new Date(),
      status: 'COMPLETED',
      answers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'SUB-002',
      userId: 'USR-002',
      accountId: 'ACC-002',
      questionGoal: 'RISK_PROFILE',
      answerDate: new Date(),
      status: 'PENDING',
      answers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    submissionRepository = createMockSubmissionRepository();

    handler = new GetAllSubmissionsHandler(submissionRepository);
  });

  describe('execute', () => {
    it('should return all submissions for goal', async () => {
      // Arrange
      const query = new GetAllSubmissionsQuery('RISK_PROFILE');
      submissionRepository.findAll.mockResolvedValue(mockSubmissions as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'RISK_PROFILE',
        userId: undefined,
        paginationOptions: undefined,
      });
    });

    it('should filter by userId when provided', async () => {
      // Arrange
      const query = new GetAllSubmissionsQuery(
        'RISK_PROFILE',
        undefined,
        'USR-001',
      );
      submissionRepository.findAll.mockResolvedValue([
        mockSubmissions[0],
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'RISK_PROFILE',
        userId: 'USR-001',
        paginationOptions: undefined,
      });
    });

    it('should apply pagination options', async () => {
      // Arrange
      const paginationOptions = { page: 1, limit: 10 };
      const query = new GetAllSubmissionsQuery(
        'RISK_PROFILE',
        paginationOptions,
      );
      submissionRepository.findAll.mockResolvedValue(mockSubmissions as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'RISK_PROFILE',
        userId: undefined,
        paginationOptions: { page: 1, limit: 10 },
      });
    });

    it('should return empty array when no submissions found', async () => {
      // Arrange
      const query = new GetAllSubmissionsQuery('UNKNOWN_GOAL');
      submissionRepository.findAll.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should pass all parameters to repository', async () => {
      // Arrange
      const paginationOptions = { page: 2, limit: 20 };
      const query = new GetAllSubmissionsQuery(
        'KYC',
        paginationOptions,
        'USR-123',
      );
      submissionRepository.findAll.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'KYC',
        userId: 'USR-123',
        paginationOptions: { page: 2, limit: 20 },
      });
    });
  });
});

import { GetSubmissionsHandler } from '@core/application/questionnaire/queries/get-submissions/get-submissions.handler';
import { GetSubmissionsQuery } from '@core/application/questionnaire/queries/get-submissions/get-submissions.query';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import { createMockSubmissionRepository } from '@test/helpers';

describe('GetSubmissionsHandler', () => {
  let handler: GetSubmissionsHandler;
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
      userId: 'USR-001',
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

    handler = new GetSubmissionsHandler(submissionRepository);
  });

  describe('execute', () => {
    it('should return submissions for user and goal', async () => {
      // Arrange
      const query = new GetSubmissionsQuery('USR-001', 'RISK_PROFILE');
      submissionRepository.findByUserAndGoal.mockResolvedValue(
        mockSubmissions as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledWith(
        'USR-001',
        'RISK_PROFILE',
      );
    });

    it('should return empty array when no submissions found', async () => {
      // Arrange
      const query = new GetSubmissionsQuery('USR-999', 'RISK_PROFILE');
      submissionRepository.findByUserAndGoal.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should pass userId and questionGoal to repository', async () => {
      // Arrange
      const query = new GetSubmissionsQuery('USR-123', 'KYC');
      submissionRepository.findByUserAndGoal.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledWith(
        'USR-123',
        'KYC',
      );
      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledTimes(1);
    });

    it('should return single submission when only one exists', async () => {
      // Arrange
      const query = new GetSubmissionsQuery('USR-001', 'RISK_PROFILE');
      submissionRepository.findByUserAndGoal.mockResolvedValue([
        mockSubmissions[0],
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('SUB-001');
    });
  });
});

import { GetSubmissionsHandler } from '@core/application/questionnaire/queries/get-submissions/get-submissions.handler';
import { GetSubmissionsQuery } from '@core/application/questionnaire/queries/get-submissions/get-submissions.query';

describe('GetSubmissionsHandler', () => {
  let handler: GetSubmissionsHandler;
  let submissionRepository: any;

  const mockSubmissions = [
    {
      id: 'sub-001',
      userId: 'user-123',
      questionGoal: 'risk_assessment',
      totalScore: 75,
      riskProfile: 'Moderate',
      status: 'approved',
      createdAt: new Date('2025-01-10'),
    },
    {
      id: 'sub-002',
      userId: 'user-123',
      questionGoal: 'risk_assessment',
      totalScore: 80,
      riskProfile: 'Moderate-Aggressive',
      status: 'approved',
      createdAt: new Date('2025-01-15'),
    },
  ];

  beforeEach(() => {
    submissionRepository = {
      findByUserAndGoal: jest.fn(),
    };

    handler = new GetSubmissionsHandler(submissionRepository);
  });

  describe('execute', () => {
    it('should return submissions for user and goal', async () => {
      const query = new GetSubmissionsQuery('user-123', 'risk_assessment');

      submissionRepository.findByUserAndGoal.mockResolvedValue(mockSubmissions);

      const result = await handler.execute(query);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('sub-001');
      expect(result[1].id).toBe('sub-002');
      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledWith(
        'user-123',
        'risk_assessment',
      );
    });

    it('should return empty array when no submissions found', async () => {
      const query = new GetSubmissionsQuery('user-456', 'investment_goals');

      submissionRepository.findByUserAndGoal.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result).toHaveLength(0);
      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledWith(
        'user-456',
        'investment_goals',
      );
    });

    it('should filter by different question goals', async () => {
      const query = new GetSubmissionsQuery('user-123', 'financial_planning');

      const planningSubmissions = [
        {
          id: 'sub-003',
          userId: 'user-123',
          questionGoal: 'financial_planning',
          totalScore: 60,
          status: 'pending',
          createdAt: new Date('2025-01-20'),
        },
      ];

      submissionRepository.findByUserAndGoal.mockResolvedValue(
        planningSubmissions,
      );

      const result = await handler.execute(query);

      expect(result).toHaveLength(1);
      expect(result[0].questionGoal).toBe('financial_planning');
      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledWith(
        'user-123',
        'financial_planning',
      );
    });

    it('should handle pagination options if provided', async () => {
      const query = new GetSubmissionsQuery('user-123', 'risk_assessment', {
        page: 1,
        limit: 10,
      });

      submissionRepository.findByUserAndGoal.mockResolvedValue(mockSubmissions);

      await handler.execute(query);

      expect(submissionRepository.findByUserAndGoal).toHaveBeenCalledWith(
        'user-123',
        'risk_assessment',
      );
    });
  });
});

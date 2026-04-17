import { GetAllSubmissionsHandler } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.handler';
import { GetAllSubmissionsQuery } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.query';

describe('GetAllSubmissionsHandler', () => {
  let handler: GetAllSubmissionsHandler;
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
      userId: 'user-456',
      questionGoal: 'risk_assessment',
      totalScore: 85,
      riskProfile: 'Aggressive',
      status: 'approved',
      createdAt: new Date('2025-01-12'),
    },
    {
      id: 'sub-003',
      userId: 'user-789',
      questionGoal: 'risk_assessment',
      totalScore: 50,
      riskProfile: 'Conservative',
      status: 'pending',
      createdAt: new Date('2025-01-15'),
    },
  ];

  beforeEach(() => {
    submissionRepository = {
      findAll: jest.fn(),
    };

    handler = new GetAllSubmissionsHandler(submissionRepository);
  });

  describe('execute', () => {
    it('should return all submissions for question goal', async () => {
      const query = new GetAllSubmissionsQuery('risk_assessment');

      submissionRepository.findAll.mockResolvedValue(mockSubmissions);

      const result = await handler.execute(query);

      expect(result).toHaveLength(3);
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'risk_assessment',
        userId: undefined,
        paginationOptions: undefined,
      });
    });

    it('should filter by user id when provided', async () => {
      const query = new GetAllSubmissionsQuery(
        'risk_assessment',
        undefined,
        'user-123',
      );

      const filteredSubmissions = [mockSubmissions[0]];
      submissionRepository.findAll.mockResolvedValue(filteredSubmissions);

      const result = await handler.execute(query);

      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe('user-123');
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'risk_assessment',
        userId: 'user-123',
        paginationOptions: undefined,
      });
    });

    it('should return empty array when no submissions found', async () => {
      const query = new GetAllSubmissionsQuery('nonexistent_goal');

      submissionRepository.findAll.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result).toHaveLength(0);
    });

    it('should handle pagination options', async () => {
      const paginationOptions = { page: 2, limit: 10 };
      const query = new GetAllSubmissionsQuery(
        'risk_assessment',
        paginationOptions,
      );

      submissionRepository.findAll.mockResolvedValue(
        mockSubmissions.slice(0, 2),
      );

      const result = await handler.execute(query);

      expect(result).toHaveLength(2);
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'risk_assessment',
        userId: undefined,
        paginationOptions: { page: 2, limit: 10 },
      });
    });

    it('should filter by different question goals', async () => {
      const query = new GetAllSubmissionsQuery('investment_goals');

      const investmentSubmissions = [
        {
          id: 'sub-010',
          userId: 'user-123',
          questionGoal: 'investment_goals',
          totalScore: 90,
          status: 'approved',
          createdAt: new Date('2025-01-18'),
        },
      ];

      submissionRepository.findAll.mockResolvedValue(investmentSubmissions);

      const result = await handler.execute(query);

      expect(result).toHaveLength(1);
      expect(result[0].questionGoal).toBe('investment_goals');
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'investment_goals',
        userId: undefined,
        paginationOptions: undefined,
      });
    });

    it('should combine pagination and user filter', async () => {
      const paginationOptions = { page: 1, limit: 5 };
      const query = new GetAllSubmissionsQuery(
        'risk_assessment',
        paginationOptions,
        'user-456',
      );

      const filteredSubmissions = [mockSubmissions[1]];
      submissionRepository.findAll.mockResolvedValue(filteredSubmissions);

      const result = await handler.execute(query);

      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe('user-456');
      expect(submissionRepository.findAll).toHaveBeenCalledWith({
        questionGoal: 'risk_assessment',
        userId: 'user-456',
        paginationOptions: { page: 1, limit: 5 },
      });
    });
  });
});

import { GetSubmissionByIdHandler } from '@core/application/questionnaire/queries/get-submission-by-id/get-submission-by-id.handler';
import { GetSubmissionByIdQuery } from '@core/application/questionnaire/queries/get-submission-by-id/get-submission-by-id.query';
import {
  SubmissionNotFoundError,
  UnauthorizedSubmissionAccessError,
} from '@core/domain/questionnaire/errors';

describe('GetSubmissionByIdHandler', () => {
  let handler: GetSubmissionByIdHandler;
  let submissionRepository: any;
  let roleRepository: any;

  const mockSubmission = {
    id: 'sub-123',
    userId: 'user-123',
    totalScore: 75,
    riskProfile: 'Moderate',
    status: 'approved',
    answers: [
      { questionId: 'q-1', answer: 'A', score: 25 },
      { questionId: 'q-2', answer: 'B', score: 50 },
    ],
    createdAt: new Date('2025-01-15'),
  };

  const mockClientRole = {
    id: 'role-client',
    name: 'Client',
    userType: 'client',
  };

  const mockAgentRole = {
    id: 'role-agent',
    name: 'Agent',
    userType: 'agent',
  };

  const mockAdminRole = {
    id: 'role-admin',
    name: 'Admin',
    userType: 'admin',
  };

  beforeEach(() => {
    submissionRepository = {
      findByIdWithAnswers: jest.fn(),
    };

    roleRepository = {
      findById: jest.fn(),
    };

    handler = new GetSubmissionByIdHandler(
      submissionRepository,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should return submission for owner', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-123',
        'user-123',
        'role-client',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );
      roleRepository.findById.mockResolvedValue(mockClientRole);

      const result = await handler.execute(query);

      expect(result).toBe(mockSubmission);
      expect(result.id).toBe('sub-123');
    });

    it('should return submission for agent (staff)', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-123',
        'agent-user',
        'role-agent',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );
      roleRepository.findById.mockResolvedValue(mockAgentRole);

      const result = await handler.execute(query);

      expect(result).toBe(mockSubmission);
    });

    it('should return submission for admin (staff)', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-123',
        'admin-user',
        'role-admin',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );
      roleRepository.findById.mockResolvedValue(mockAdminRole);

      const result = await handler.execute(query);

      expect(result).toBe(mockSubmission);
    });

    it('should throw error when submission not found', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-nonexistent',
        'user-123',
        'role-client',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        SubmissionNotFoundError,
      );
    });

    it('should throw error for non-owner client trying to access', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-123',
        'other-user',
        'role-client',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );
      roleRepository.findById.mockResolvedValue(mockClientRole);

      await expect(handler.execute(query)).rejects.toThrow(
        UnauthorizedSubmissionAccessError,
      );
    });

    it('should throw error when role not found and user is not owner', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-123',
        'other-user',
        'role-nonexistent',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );
      roleRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        UnauthorizedSubmissionAccessError,
      );
    });

    it('should allow access when user is owner regardless of role', async () => {
      const query = new GetSubmissionByIdQuery(
        'sub-123',
        'user-123',
        'role-nonexistent',
      );

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );
      roleRepository.findById.mockResolvedValue(null);

      const result = await handler.execute(query);

      expect(result).toBe(mockSubmission);
    });

    it('should handle empty requestingUserRole', async () => {
      const query = new GetSubmissionByIdQuery('sub-123', 'user-123', '');

      submissionRepository.findByIdWithAnswers.mockResolvedValue(
        mockSubmission,
      );

      const result = await handler.execute(query);

      expect(result).toBe(mockSubmission);
      expect(roleRepository.findById).not.toHaveBeenCalled();
    });
  });
});

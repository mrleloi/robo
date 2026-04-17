import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { QUESTIONNAIRE_GOALS } from '@/types/riskProfile';

import {
  getMySubmissions,
  getQuestions,
  getSubmissionById,
  submitQuestionnaire,
} from './riskProfile';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('RiskProfile API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getQuestions', () => {
    it('should fetch questions with default goal', async () => {
      const mockQuestions = [
        {
          id: 'q1',
          name: 'question1',
          displayName: 'Question 1',
          questionDetail: 'Detail',
          answerType: 'SINGLE_CHOICE',
          page: '1',
          sequence: 1,
        },
      ];
      vi.mocked(apiManager.get).mockResolvedValue(mockQuestions);

      const result = await getQuestions();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/questionnaires/RISK_PROFILE/questions');
      expect(result).toEqual(mockQuestions);
    });

    it('should fetch questions with specific goal', async () => {
      const mockQuestions = [
        {
          id: 'q1',
          name: 'kyc_question',
          displayName: 'KYC',
          questionDetail: 'KYC Detail',
          answerType: 'TEXT',
          page: '1',
          sequence: 1,
        },
      ];
      vi.mocked(apiManager.get).mockResolvedValue(mockQuestions);

      const result = await getQuestions(QUESTIONNAIRE_GOALS.KYC);

      expect(apiManager.get).toHaveBeenCalledWith('/v1/questionnaires/KYC/questions');
      expect(result).toEqual(mockQuestions);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Questions fetch failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getQuestions()).rejects.toThrow('Questions fetch failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get questions failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('submitQuestionnaire', () => {
    it('should submit questionnaire answers', async () => {
      const mockResponse = {
        id: 'submission-1',
        userId: '1',
        questionGoal: 'RISK_PROFILE',
        answerDate: '2024-01-01',
        riskProfile: {
          type: 'MODERATE',
          name: 'Moderate',
          score: 50,
          isOverridden: false,
          description: 'desc',
        },
        createdAt: '2024-01-01',
      };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const answers = [{ questionId: 'q1', answer: 'medium' }];
      const result = await submitQuestionnaire(QUESTIONNAIRE_GOALS.RISK_PROFILE, answers);

      expect(apiManager.post).toHaveBeenCalledWith('/v1/questionnaires/RISK_PROFILE/submissions', {
        answers,
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Submit failed');
      vi.mocked(apiManager.post).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(submitQuestionnaire(QUESTIONNAIRE_GOALS.RISK_PROFILE, [])).rejects.toThrow(
        'Submit failed',
      );
      expect(consoleSpy).toHaveBeenCalledWith('Submit questionnaire failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getMySubmissions', () => {
    it('should fetch submissions with default params', async () => {
      const mockSubmissions = [
        { id: 'sub-1', userId: '1', questionGoal: 'RISK_PROFILE', answerDate: '', createdAt: '' },
      ];
      vi.mocked(apiManager.get).mockResolvedValue(mockSubmissions);

      const result = await getMySubmissions();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/questionnaires/RISK_PROFILE/submissions', {
        params: { page: 1, limit: 10 },
      });
      expect(result).toEqual(mockSubmissions);
    });

    it('should fetch submissions with custom params', async () => {
      const mockSubmissions: never[] = [];
      vi.mocked(apiManager.get).mockResolvedValue(mockSubmissions);

      const result = await getMySubmissions(QUESTIONNAIRE_GOALS.KYC, 2, 5);

      expect(apiManager.get).toHaveBeenCalledWith('/v1/questionnaires/KYC/submissions', {
        params: { page: 2, limit: 5 },
      });
      expect(result).toEqual(mockSubmissions);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Fetch submissions failed');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getMySubmissions()).rejects.toThrow('Fetch submissions failed');
      expect(consoleSpy).toHaveBeenCalledWith('Get my submissions failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('getSubmissionById', () => {
    it('should fetch submission by ID', async () => {
      const mockSubmission = {
        id: 'sub-1',
        userId: '1',
        questionGoal: 'RISK_PROFILE',
        answerDate: '',
        createdAt: '',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockSubmission);

      const result = await getSubmissionById(QUESTIONNAIRE_GOALS.RISK_PROFILE, 'sub-1');

      expect(apiManager.get).toHaveBeenCalledWith(
        '/v1/questionnaires/RISK_PROFILE/submissions/sub-1',
      );
      expect(result).toEqual(mockSubmission);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Submission not found');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        getSubmissionById(QUESTIONNAIRE_GOALS.RISK_PROFILE, 'invalid-id'),
      ).rejects.toThrow('Submission not found');
      expect(consoleSpy).toHaveBeenCalledWith('Get submission by ID failed:', mockError);
      consoleSpy.mockRestore();
    });
  });
});

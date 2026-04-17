import {
  ScoringService,
  AnswerInput,
  QuestionWithOptions,
  AnswerWithContext,
  QuestionWithName,
} from '@core/domain/questionnaire/services/scoring.service';
import { RiskProfileType } from '@core/domain/questionnaire/value-objects/risk-profile.vo';

describe('ScoringService', () => {
  describe('calculateTotalScore', () => {
    it('should sum scores from all answers', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A', score: 10 },
        { questionId: 'q2', value: 'B', score: 15 },
        { questionId: 'q3', value: 'C', score: 5 },
      ];
      const questions: QuestionWithOptions[] = [
        { id: 'q1' },
        { id: 'q2' },
        { id: 'q3' },
      ];

      const score = ScoringService.calculateTotalScore(answers, questions);

      expect(score).toBe(30);
    });

    it('should look up score from question options when not provided in answer', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'optionA' },
        { questionId: 'q2', value: 'optionB' },
      ];
      const questions: QuestionWithOptions[] = [
        {
          id: 'q1',
          answerOptions: [
            { value: 'optionA', score: 20 },
            { value: 'optionB', score: 10 },
          ],
        },
        {
          id: 'q2',
          answerOptions: [
            { value: 'optionA', score: 5 },
            { value: 'optionB', score: 25 },
          ],
        },
      ];

      const score = ScoringService.calculateTotalScore(answers, questions);

      expect(score).toBe(45);
    });

    it('should skip confirmation questions', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A', score: 10 },
        { questionId: 'cq1', value: 'yes', score: 100 },
      ];
      const questions: QuestionWithOptions[] = [
        { id: 'q1' },
        { id: 'cq1', isConfirmation: true },
      ];

      const score = ScoringService.calculateTotalScore(answers, questions);

      expect(score).toBe(10); // Confirmation question score excluded
    });

    it('should return 0 for unknown question', () => {
      const answers: AnswerInput[] = [
        { questionId: 'unknown', value: 'A', score: 10 },
      ];
      const questions: QuestionWithOptions[] = [{ id: 'q1' }];

      const score = ScoringService.calculateTotalScore(answers, questions);

      expect(score).toBe(0);
    });

    it('should return 0 when answer value not found in options', () => {
      const answers: AnswerInput[] = [{ questionId: 'q1', value: 'unknown' }];
      const questions: QuestionWithOptions[] = [
        {
          id: 'q1',
          answerOptions: [{ value: 'optionA', score: 10 }],
        },
      ];

      const score = ScoringService.calculateTotalScore(answers, questions);

      expect(score).toBe(0);
    });
  });

  describe('hasConfirmationOverride', () => {
    it('should return true when confirmation question answered yes', () => {
      const answers: AnswerInput[] = [{ questionId: 'cq1', value: 'yes' }];
      const questions: QuestionWithOptions[] = [
        { id: 'cq1', isConfirmation: true },
      ];

      const result = ScoringService.hasConfirmationOverride(answers, questions);

      expect(result).toBe(true);
    });

    it('should return true for "true" answer', () => {
      const answers: AnswerInput[] = [{ questionId: 'cq1', value: 'true' }];
      const questions: QuestionWithOptions[] = [
        { id: 'cq1', isConfirmation: true },
      ];

      const result = ScoringService.hasConfirmationOverride(answers, questions);

      expect(result).toBe(true);
    });

    it('should return true for case-insensitive yes', () => {
      const answers: AnswerInput[] = [{ questionId: 'cq1', value: 'YES' }];
      const questions: QuestionWithOptions[] = [
        { id: 'cq1', isConfirmation: true },
      ];

      const result = ScoringService.hasConfirmationOverride(answers, questions);

      expect(result).toBe(true);
    });

    it('should return false when confirmation question answered no', () => {
      const answers: AnswerInput[] = [{ questionId: 'cq1', value: 'no' }];
      const questions: QuestionWithOptions[] = [
        { id: 'cq1', isConfirmation: true },
      ];

      const result = ScoringService.hasConfirmationOverride(answers, questions);

      expect(result).toBe(false);
    });

    it('should return false when no confirmation questions', () => {
      const answers: AnswerInput[] = [{ questionId: 'q1', value: 'yes' }];
      const questions: QuestionWithOptions[] = [{ id: 'q1' }];

      const result = ScoringService.hasConfirmationOverride(answers, questions);

      expect(result).toBe(false);
    });
  });

  describe('calculateRiskProfile', () => {
    it('should return Aggressive profile for low score', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A', score: 20 },
      ];
      const questions: QuestionWithOptions[] = [{ id: 'q1' }];

      const profile = ScoringService.calculateRiskProfile(answers, questions);

      expect(profile.type).toBe(RiskProfileType.AGGRESSIVE);
      expect(profile.score).toBe(20);
    });

    it('should return Balanced profile for medium score', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A', score: 40 },
      ];
      const questions: QuestionWithOptions[] = [{ id: 'q1' }];

      const profile = ScoringService.calculateRiskProfile(answers, questions);

      expect(profile.type).toBe(RiskProfileType.BALANCED);
      expect(profile.score).toBe(40);
    });

    it('should return Conservative profile for high score', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A', score: 50 },
      ];
      const questions: QuestionWithOptions[] = [{ id: 'q1' }];

      const profile = ScoringService.calculateRiskProfile(answers, questions);

      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(profile.score).toBe(50);
    });

    it('should override to Conservative when confirmation question is yes', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A', score: 10 }, // Would normally be Aggressive
        { questionId: 'cq1', value: 'yes' },
      ];
      const questions: QuestionWithOptions[] = [
        { id: 'q1' },
        { id: 'cq1', isConfirmation: true },
      ];

      const profile = ScoringService.calculateRiskProfile(answers, questions);

      expect(profile.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(profile.isOverridden).toBe(true);
    });
  });

  describe('validateRequiredAnswers', () => {
    it('should return valid when all required questions answered', () => {
      const answers: AnswerInput[] = [
        { questionId: 'q1', value: 'A' },
        { questionId: 'q2', value: 'B' },
      ];
      const requiredIds = ['q1', 'q2'];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );

      expect(result.isValid).toBe(true);
      expect(result.missingIds).toEqual([]);
    });

    it('should return invalid with missing IDs', () => {
      const answers: AnswerInput[] = [{ questionId: 'q1', value: 'A' }];
      const requiredIds = ['q1', 'q2', 'q3'];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );

      expect(result.isValid).toBe(false);
      expect(result.missingIds).toEqual(['q2', 'q3']);
    });
  });

  describe('calculateMaxPossibleScore', () => {
    it('should return max score from all questions', () => {
      const questions: QuestionWithOptions[] = [
        {
          id: 'q1',
          answerOptions: [
            { value: 'A', score: 5 },
            { value: 'B', score: 10 },
          ],
        },
        {
          id: 'q2',
          answerOptions: [
            { value: 'A', score: 3 },
            { value: 'B', score: 8 },
          ],
        },
      ];

      const maxScore = ScoringService.calculateMaxPossibleScore(questions);

      expect(maxScore).toBe(18); // 10 + 8
    });

    it('should exclude confirmation questions', () => {
      const questions: QuestionWithOptions[] = [
        {
          id: 'q1',
          answerOptions: [{ value: 'A', score: 10 }],
        },
        {
          id: 'cq1',
          isConfirmation: true,
          answerOptions: [{ value: 'yes', score: 100 }],
        },
      ];

      const maxScore = ScoringService.calculateMaxPossibleScore(questions);

      expect(maxScore).toBe(10);
    });
  });

  describe('calculateMinPossibleScore', () => {
    it('should return min score from all questions', () => {
      const questions: QuestionWithOptions[] = [
        {
          id: 'q1',
          answerOptions: [
            { value: 'A', score: 5 },
            { value: 'B', score: 10 },
          ],
        },
        {
          id: 'q2',
          answerOptions: [
            { value: 'A', score: 3 },
            { value: 'B', score: 8 },
          ],
        },
      ];

      const minScore = ScoringService.calculateMinPossibleScore(questions);

      expect(minScore).toBe(8); // 5 + 3
    });
  });

  describe('validateConsistency', () => {
    it('should block Aggressive when cannot afford losses', () => {
      const answers: AnswerWithContext[] = [
        {
          questionId: 'q1',
          value: 'cannot afford',
          questionName: 'loss tolerance',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'q1', name: 'loss tolerance' },
      ];

      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.AGGRESSIVE,
      );

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Cannot select Aggressive');
    });

    it('should warn when conservative strategy with Aggressive profile', () => {
      const answers: AnswerWithContext[] = [
        {
          questionId: 'q1',
          value: 'preserve capital',
          questionName: 'investment strategy',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'q1', name: 'investment strategy' },
      ];

      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.AGGRESSIVE,
      );

      expect(result.valid).toBe(true);
      expect(result.warnings).toContain(
        'Your investment strategy preference suggests a more conservative approach',
      );
    });

    it('should warn when loss aversion with Aggressive profile', () => {
      const answers: AnswerWithContext[] = [
        {
          questionId: 'q1',
          value: 'sell immediately',
          questionName: 'loss reaction',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'q1', name: 'loss reaction' },
      ];

      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.AGGRESSIVE,
      );

      expect(result.valid).toBe(true);
      expect(result.warnings).toContain(
        'Your reaction to losses suggests lower risk tolerance than an Aggressive profile',
      );
    });

    it('should return valid with no warnings for Conservative profile', () => {
      const answers: AnswerWithContext[] = [
        {
          questionId: 'q1',
          value: 'sell immediately',
          questionName: 'loss reaction',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'q1', name: 'loss reaction' },
      ];

      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.CONSERVATIVE,
      );

      expect(result.valid).toBe(true);
      expect(result.warnings).toEqual([]);
    });
  });
});

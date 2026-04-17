import {
  ScoringService,
  AnswerInput,
  QuestionWithOptions,
  AnswerWithContext,
  QuestionWithName,
} from '@core/domain/questionnaire/services/scoring.service';
import { RiskProfileType } from '@core/domain/questionnaire/value-objects/risk-profile.vo';

describe('ScoringService', () => {
  const mockQuestions: QuestionWithOptions[] = [
    {
      id: 'Q1',
      answerOptions: [
        { value: 'A', score: 5 },
        { value: 'B', score: 10 },
        { value: 'C', score: 15 },
      ],
    },
    {
      id: 'Q2',
      answerOptions: [
        { value: 'A', score: 3 },
        { value: 'B', score: 6 },
        { value: 'C', score: 9 },
      ],
    },
    {
      id: 'CQ1',
      isConfirmation: true,
      answerOptions: [
        { value: 'yes', score: 0 },
        { value: 'no', score: 0 },
      ],
    },
  ];

  describe('calculateTotalScore', () => {
    it('should calculate total score from answers', () => {
      // Arrange
      const answers: AnswerInput[] = [
        { questionId: 'Q1', value: 'B' },
        { questionId: 'Q2', value: 'C' },
      ];

      // Act
      const result = ScoringService.calculateTotalScore(answers, mockQuestions);

      // Assert
      expect(result).toBe(19); // 10 + 9
    });

    it('should ignore confirmation questions in score calculation', () => {
      // Arrange
      const answers: AnswerInput[] = [
        { questionId: 'Q1', value: 'A' },
        { questionId: 'CQ1', value: 'yes' },
      ];

      // Act
      const result = ScoringService.calculateTotalScore(answers, mockQuestions);

      // Assert
      expect(result).toBe(5); // Only Q1's score
    });

    it('should use provided score if answer has score attached', () => {
      // Arrange
      const answers: AnswerInput[] = [
        { questionId: 'Q1', value: 'A', score: 100 },
      ];

      // Act
      const result = ScoringService.calculateTotalScore(answers, mockQuestions);

      // Assert
      expect(result).toBe(100); // Uses provided score, not lookup
    });

    it('should return 0 for unknown question', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'UNKNOWN', value: 'A' }];

      // Act
      const result = ScoringService.calculateTotalScore(answers, mockQuestions);

      // Assert
      expect(result).toBe(0);
    });

    it('should return 0 for unknown answer value', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'Q1', value: 'UNKNOWN' }];

      // Act
      const result = ScoringService.calculateTotalScore(answers, mockQuestions);

      // Assert
      expect(result).toBe(0);
    });
  });

  describe('calculateRiskProfile', () => {
    it('should return Aggressive profile for score <= 30', () => {
      // Arrange
      const answers: AnswerInput[] = [
        { questionId: 'Q1', value: 'A' },
        { questionId: 'Q2', value: 'A' },
      ];

      // Act
      const result = ScoringService.calculateRiskProfile(
        answers,
        mockQuestions,
      );

      // Assert
      expect(result.type).toBe(RiskProfileType.AGGRESSIVE);
      expect(result.score).toBe(8); // 5 + 3
    });

    it('should return Balanced profile for score 31-47', () => {
      // Arrange - need questions that sum to 31-47
      const questions: QuestionWithOptions[] = [
        { id: 'Q1', answerOptions: [{ value: 'A', score: 35 }] },
      ];
      const answers: AnswerInput[] = [{ questionId: 'Q1', value: 'A' }];

      // Act
      const result = ScoringService.calculateRiskProfile(answers, questions);

      // Assert
      expect(result.type).toBe(RiskProfileType.BALANCED);
      expect(result.score).toBe(35);
    });

    it('should return Conservative profile for score >= 48', () => {
      // Arrange
      const questions: QuestionWithOptions[] = [
        { id: 'Q1', answerOptions: [{ value: 'A', score: 50 }] },
      ];
      const answers: AnswerInput[] = [{ questionId: 'Q1', value: 'A' }];

      // Act
      const result = ScoringService.calculateRiskProfile(answers, questions);

      // Assert
      expect(result.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(result.score).toBe(50);
    });

    it('should override to Conservative when confirmation question answered yes', () => {
      // Arrange - score would be Aggressive, but CQ overrides
      const answers: AnswerInput[] = [
        { questionId: 'Q1', value: 'A' }, // score: 5
        { questionId: 'CQ1', value: 'yes' },
      ];

      // Act
      const result = ScoringService.calculateRiskProfile(
        answers,
        mockQuestions,
      );

      // Assert
      expect(result.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(result.isOverridden).toBe(true);
      expect(result.score).toBe(5); // Original score preserved
    });
  });

  describe('hasConfirmationOverride', () => {
    it('should return true when yes answer to confirmation question', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'CQ1', value: 'yes' }];

      // Act
      const result = ScoringService.hasConfirmationOverride(
        answers,
        mockQuestions,
      );

      // Assert
      expect(result).toBe(true);
    });

    it('should return true for TRUE value (case insensitive)', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'CQ1', value: 'TRUE' }];

      // Act
      const result = ScoringService.hasConfirmationOverride(
        answers,
        mockQuestions,
      );

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when no answer to confirmation question', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'CQ1', value: 'no' }];

      // Act
      const result = ScoringService.hasConfirmationOverride(
        answers,
        mockQuestions,
      );

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when no confirmation questions answered', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'Q1', value: 'A' }];

      // Act
      const result = ScoringService.hasConfirmationOverride(
        answers,
        mockQuestions,
      );

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('validateRequiredAnswers', () => {
    it('should return valid when all required questions answered', () => {
      // Arrange
      const answers: AnswerInput[] = [
        { questionId: 'Q1', value: 'A' },
        { questionId: 'Q2', value: 'B' },
      ];
      const requiredIds = ['Q1', 'Q2'];

      // Act
      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );

      // Assert
      expect(result.isValid).toBe(true);
      expect(result.missingIds).toEqual([]);
    });

    it('should return invalid with missing IDs', () => {
      // Arrange
      const answers: AnswerInput[] = [{ questionId: 'Q1', value: 'A' }];
      const requiredIds = ['Q1', 'Q2', 'Q3'];

      // Act
      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.missingIds).toEqual(['Q2', 'Q3']);
    });
  });

  describe('calculateMaxPossibleScore', () => {
    it('should calculate max score from all questions', () => {
      // Act
      const result = ScoringService.calculateMaxPossibleScore(mockQuestions);

      // Assert - Q1 max: 15, Q2 max: 9, CQ1 ignored
      expect(result).toBe(24);
    });

    it('should skip confirmation questions', () => {
      // Arrange
      const questions: QuestionWithOptions[] = [
        {
          id: 'CQ1',
          isConfirmation: true,
          answerOptions: [{ value: 'yes', score: 100 }],
        },
      ];

      // Act
      const result = ScoringService.calculateMaxPossibleScore(questions);

      // Assert
      expect(result).toBe(0);
    });
  });

  describe('calculateMinPossibleScore', () => {
    it('should calculate min score from all questions', () => {
      // Act
      const result = ScoringService.calculateMinPossibleScore(mockQuestions);

      // Assert - Q1 min: 5, Q2 min: 3
      expect(result).toBe(8);
    });

    it('should skip questions with no positive scores', () => {
      // Arrange
      const questions: QuestionWithOptions[] = [
        { id: 'Q1', answerOptions: [{ value: 'A', score: 0 }] },
      ];

      // Act
      const result = ScoringService.calculateMinPossibleScore(questions);

      // Assert
      expect(result).toBe(0);
    });
  });

  describe('validateConsistency', () => {
    it('should return valid for consistent Balanced profile', () => {
      // Arrange
      const answers: AnswerWithContext[] = [
        { questionId: 'Q1', value: 'moderate', questionName: 'loss tolerance' },
      ];
      const questions: QuestionWithName[] = [
        { id: 'Q1', name: 'loss tolerance' },
      ];

      // Act
      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.BALANCED,
      );

      // Assert
      expect(result.valid).toBe(true);
      expect(result.warnings).toEqual([]);
    });

    it('should block when cannot afford loss with Aggressive profile', () => {
      // Arrange
      const answers: AnswerWithContext[] = [
        {
          questionId: 'Q1',
          value: 'cannot afford any losses',
          questionName: 'loss tolerance',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'Q1', name: 'loss tolerance' },
      ];

      // Act
      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.AGGRESSIVE,
      );

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Cannot select Aggressive profile');
    });

    it('should warn when conservative strategy with Aggressive profile', () => {
      // Arrange
      const answers: AnswerWithContext[] = [
        {
          questionId: 'Q1',
          value: 'preserve capital',
          questionName: 'investment strategy',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'Q1', name: 'investment strategy' },
      ];

      // Act
      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.AGGRESSIVE,
      );

      // Assert
      expect(result.valid).toBe(true);
      expect(result.warnings).toContain(
        'Your investment strategy preference suggests a more conservative approach',
      );
    });

    it('should warn when loss aversion with Aggressive profile', () => {
      // Arrange
      const answers: AnswerWithContext[] = [
        {
          questionId: 'Q1',
          value: 'sell and cut losses',
          questionName: 'loss reaction',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'Q1', name: 'loss reaction' },
      ];

      // Act
      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.AGGRESSIVE,
      );

      // Assert
      expect(result.valid).toBe(true);
      expect(result.warnings).toContain(
        'Your reaction to losses suggests lower risk tolerance than an Aggressive profile',
      );
    });

    it('should not warn for Conservative or Balanced profiles', () => {
      // Arrange
      const answers: AnswerWithContext[] = [
        {
          questionId: 'Q1',
          value: 'sell and cut losses',
          questionName: 'loss reaction',
        },
      ];
      const questions: QuestionWithName[] = [
        { id: 'Q1', name: 'loss reaction' },
      ];

      // Act
      const result = ScoringService.validateConsistency(
        answers,
        questions,
        RiskProfileType.CONSERVATIVE,
      );

      // Assert
      expect(result.valid).toBe(true);
      expect(result.warnings).toEqual([]);
    });
  });
});

import {
  ScoringService,
  QuestionWithOptions,
  AnswerInput,
  QuestionWithName,
  AnswerWithContext,
} from './scoring.service';
import { RiskProfileType } from '../value-objects/risk-profile.vo';

describe('ScoringService', () => {
  // Helper function to create a question with options
  const createQuestion = (
    id: string,
    options: { value: string; score?: number }[],
    isConfirmation = false,
    name?: string,
  ): QuestionWithOptions & { name?: string } => ({
    id,
    answerOptions: options,
    isConfirmation,
    name,
  });

  // Helper function to create an answer
  const createAnswer = (
    questionId: string,
    value: string,
    score?: number,
    isConfirmation = false,
    questionName?: string,
  ): AnswerInput & { questionName?: string } => ({
    questionId,
    value,
    score,
    isConfirmation,
    questionName,
  });

  describe('calculateTotalScore', () => {
    it('should return 0 for empty answers', () => {
      const questions: QuestionWithOptions[] = [];
      const answers: AnswerInput[] = [];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(0);
    });

    it('should calculate total score from answer scores', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 5 },
          { value: 'b', score: 10 },
        ]),
        createQuestion('q2', [
          { value: 'a', score: 3 },
          { value: 'b', score: 7 },
        ]),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a', 5),
        createAnswer('q2', 'b', 7),
      ];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(12);
    });

    it('should look up score from question options when answer has no score', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 5 },
          { value: 'b', score: 10 },
        ]),
        createQuestion('q2', [
          { value: 'x', score: 3 },
          { value: 'y', score: 8 },
        ]),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'b'), // No score provided, should look up from options
        createAnswer('q2', 'x'), // No score provided, should look up from options
      ];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(13); // 10 + 3
    });

    it('should skip confirmation questions when calculating score', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 10 }]),
        createQuestion(
          'cq1',
          [
            { value: 'yes', score: 100 },
            { value: 'no', score: 0 },
          ],
          true,
        ), // confirmation question
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a', 10),
        createAnswer('cq1', 'yes', 100),
      ];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(10); // Should not include confirmation question score
    });

    it('should return 0 for answer not matching any option', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 5 },
          { value: 'b', score: 10 },
        ]),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'c'), // 'c' is not in options
      ];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(0);
    });

    it('should skip answers for questions not in the question list', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 5 }]),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a', 5),
        createAnswer('q999', 'x', 100), // Question not in list
      ];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(5);
    });

    it('should handle questions without answerOptions', () => {
      const questions: QuestionWithOptions[] = [
        { id: 'q1' }, // No answerOptions
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'any value')];

      const result = ScoringService.calculateTotalScore(answers, questions);
      expect(result).toBe(0);
    });
  });

  describe('hasConfirmationOverride', () => {
    it('should return false when no confirmation questions exist', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 5 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 5)];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(false);
    });

    it('should return false when confirmation question answered "no"', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [{ value: 'yes' }, { value: 'no' }], true),
      ];
      const answers: AnswerInput[] = [createAnswer('cq1', 'no')];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(false);
    });

    it('should return true when confirmation question answered "yes"', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [{ value: 'yes' }, { value: 'no' }], true),
      ];
      const answers: AnswerInput[] = [createAnswer('cq1', 'yes')];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(true);
    });

    it('should return true when confirmation question answered "Yes" (case insensitive)', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [{ value: 'yes' }, { value: 'no' }], true),
      ];
      const answers: AnswerInput[] = [createAnswer('cq1', 'Yes')];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(true);
    });

    it('should return true when confirmation question answered "YES" (uppercase)', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [], true),
      ];
      const answers: AnswerInput[] = [createAnswer('cq1', 'YES')];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(true);
    });

    it('should return true when confirmation question answered "true"', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [], true),
      ];
      const answers: AnswerInput[] = [createAnswer('cq1', 'true')];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(true);
    });

    it('should return true when any confirmation question is answered "yes"', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [], true),
        createQuestion('cq2', [], true),
      ];
      const answers: AnswerInput[] = [
        createAnswer('cq1', 'no'),
        createAnswer('cq2', 'yes'),
      ];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(true);
    });

    it('should return false when confirmation questions have no answers', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [], true),
      ];
      const answers: AnswerInput[] = [];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(false);
    });

    it('should handle whitespace in answers', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('cq1', [], true),
      ];
      const answers: AnswerInput[] = [createAnswer('cq1', '  yes  ')];

      const result = ScoringService.hasConfirmationOverride(answers, questions);
      expect(result).toBe(true);
    });
  });

  describe('calculateRiskProfile', () => {
    it('should return Aggressive profile for score <= 30', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 10 }]),
        createQuestion('q2', [{ value: 'a', score: 15 }]),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a', 10),
        createAnswer('q2', 'a', 15),
      ];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.AGGRESSIVE);
      expect(result.score).toBe(25);
      expect(result.isOverridden).toBe(false);
    });

    it('should return Aggressive profile for score of exactly 30', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 30 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 30)];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.AGGRESSIVE);
      expect(result.score).toBe(30);
    });

    it('should return Balanced profile for score 31-47', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 40 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 40)];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.BALANCED);
      expect(result.score).toBe(40);
      expect(result.isOverridden).toBe(false);
    });

    it('should return Balanced profile for score of exactly 31', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 31 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 31)];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.BALANCED);
    });

    it('should return Balanced profile for score of exactly 47', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 47 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 47)];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.BALANCED);
    });

    it('should return Conservative profile for score >= 48', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 50 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 50)];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(result.score).toBe(50);
      expect(result.isOverridden).toBe(false);
    });

    it('should return Conservative profile for score of exactly 48', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 48 }]),
      ];
      const answers: AnswerInput[] = [createAnswer('q1', 'a', 48)];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.CONSERVATIVE);
    });

    it('should return overridden Conservative when confirmation question answered "yes"', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 10 }]),
        createQuestion('cq1', [{ value: 'yes' }, { value: 'no' }], true),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a', 10),
        createAnswer('cq1', 'yes'),
      ];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(result.score).toBe(10); // Original score is preserved
      expect(result.isOverridden).toBe(true);
    });

    it('should preserve original score even when overridden to Conservative', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 5 }]),
        createQuestion('q2', [{ value: 'b', score: 10 }]),
        createQuestion('cq1', [], true),
      ];
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a', 5),
        createAnswer('q2', 'b', 10),
        createAnswer('cq1', 'yes'),
      ];

      const result = ScoringService.calculateRiskProfile(answers, questions);
      expect(result.type).toBe(RiskProfileType.CONSERVATIVE);
      expect(result.score).toBe(15); // Original score that would be Aggressive
      expect(result.isOverridden).toBe(true);
    });
  });

  describe('validateRequiredAnswers', () => {
    it('should return valid for all required questions answered', () => {
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a'),
        createAnswer('q2', 'b'),
        createAnswer('q3', 'c'),
      ];
      const requiredIds = ['q1', 'q2', 'q3'];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );
      expect(result.isValid).toBe(true);
      expect(result.missingIds).toEqual([]);
    });

    it('should return invalid with missing ids when not all answered', () => {
      const answers: AnswerInput[] = [createAnswer('q1', 'a')];
      const requiredIds = ['q1', 'q2', 'q3'];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );
      expect(result.isValid).toBe(false);
      expect(result.missingIds).toContain('q2');
      expect(result.missingIds).toContain('q3');
      expect(result.missingIds).not.toContain('q1');
    });

    it('should return valid for empty required list', () => {
      const answers: AnswerInput[] = [];
      const requiredIds: string[] = [];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );
      expect(result.isValid).toBe(true);
      expect(result.missingIds).toEqual([]);
    });

    it('should handle extra answers not in required list', () => {
      const answers: AnswerInput[] = [
        createAnswer('q1', 'a'),
        createAnswer('q2', 'b'),
        createAnswer('extra', 'value'),
      ];
      const requiredIds = ['q1', 'q2'];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );
      expect(result.isValid).toBe(true);
      expect(result.missingIds).toEqual([]);
    });

    it('should return all missing ids when no answers provided', () => {
      const answers: AnswerInput[] = [];
      const requiredIds = ['q1', 'q2'];

      const result = ScoringService.validateRequiredAnswers(
        answers,
        requiredIds,
      );
      expect(result.isValid).toBe(false);
      expect(result.missingIds).toEqual(['q1', 'q2']);
    });
  });

  describe('calculateMaxPossibleScore', () => {
    it('should return 0 for empty questions', () => {
      const questions: QuestionWithOptions[] = [];

      const result = ScoringService.calculateMaxPossibleScore(questions);
      expect(result).toBe(0);
    });

    it('should return sum of maximum scores from each question', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 5 },
          { value: 'b', score: 10 },
          { value: 'c', score: 3 },
        ]),
        createQuestion('q2', [
          { value: 'x', score: 7 },
          { value: 'y', score: 15 },
        ]),
      ];

      const result = ScoringService.calculateMaxPossibleScore(questions);
      expect(result).toBe(25); // 10 + 15
    });

    it('should skip confirmation questions', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 10 }]),
        createQuestion('cq1', [{ value: 'yes', score: 100 }], true),
      ];

      const result = ScoringService.calculateMaxPossibleScore(questions);
      expect(result).toBe(10);
    });

    it('should skip questions without answerOptions', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 10 }]),
        { id: 'q2' }, // No answerOptions
      ];

      const result = ScoringService.calculateMaxPossibleScore(questions);
      expect(result).toBe(10);
    });

    it('should treat undefined scores as 0', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a' }, // No score
          { value: 'b', score: 5 },
        ]),
      ];

      const result = ScoringService.calculateMaxPossibleScore(questions);
      expect(result).toBe(5);
    });
  });

  describe('calculateMinPossibleScore', () => {
    it('should return 0 for empty questions', () => {
      const questions: QuestionWithOptions[] = [];

      const result = ScoringService.calculateMinPossibleScore(questions);
      expect(result).toBe(0);
    });

    it('should return sum of minimum positive scores from each question', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 3 },
          { value: 'b', score: 10 },
          { value: 'c', score: 5 },
        ]),
        createQuestion('q2', [
          { value: 'x', score: 7 },
          { value: 'y', score: 2 },
        ]),
      ];

      const result = ScoringService.calculateMinPossibleScore(questions);
      expect(result).toBe(5); // 3 + 2
    });

    it('should skip confirmation questions', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 5 }]),
        createQuestion('cq1', [{ value: 'yes', score: 1 }], true),
      ];

      const result = ScoringService.calculateMinPossibleScore(questions);
      expect(result).toBe(5);
    });

    it('should ignore zero scores when calculating minimum', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 0 },
          { value: 'b', score: 5 },
          { value: 'c', score: 10 },
        ]),
      ];

      const result = ScoringService.calculateMinPossibleScore(questions);
      expect(result).toBe(5); // Minimum positive score
    });

    it('should return 0 for questions with only zero or no scores', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [
          { value: 'a', score: 0 },
          { value: 'b' }, // undefined score
        ]),
      ];

      const result = ScoringService.calculateMinPossibleScore(questions);
      expect(result).toBe(0);
    });

    it('should skip questions without answerOptions', () => {
      const questions: QuestionWithOptions[] = [
        createQuestion('q1', [{ value: 'a', score: 3 }]),
        { id: 'q2' },
      ];

      const result = ScoringService.calculateMinPossibleScore(questions);
      expect(result).toBe(3);
    });
  });

  describe('validateConsistency', () => {
    describe('FR-3.2: Cannot afford losses + Aggressive = BLOCK', () => {
      it('should return invalid when user cannot afford losses and profile is Aggressive', () => {
        const questions: QuestionWithName[] = [
          createQuestion(
            'q1',
            [{ value: 'no', score: 5 }],
            false,
            'loss tolerance',
          ),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer('q1', 'no', undefined, false, 'loss tolerance'),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(false);
        expect(result.error).toContain('cannot afford');
        expect(result.warnings).toEqual([]);
      });

      it('should detect "cannot afford" phrase in answer', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss affordability'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'I cannot afford any losses',
            undefined,
            false,
            'loss affordability',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(false);
      });

      it('should detect "can\'t afford" phrase in answer', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss tolerance'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            "I can't afford losses",
            undefined,
            false,
            'loss tolerance',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(false);
      });

      it('should be valid for non-Aggressive profiles even with loss intolerance', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss tolerance'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer('q1', 'no', undefined, false, 'loss tolerance'),
        ];

        const resultBalanced = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.BALANCED,
        );
        expect(resultBalanced.valid).toBe(true);

        const resultConservative = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.CONSERVATIVE,
        );
        expect(resultConservative.valid).toBe(true);
      });
    });

    describe('FR-3.3: Conservative strategy + Aggressive profile = WARNING', () => {
      it('should add warning when conservative strategy selected with Aggressive profile', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'investment strategy'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'conservative approach',
            undefined,
            false,
            'investment strategy',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(1);
        expect(result.warnings[0]).toContain('conservative');
      });

      it('should detect "preserve capital" as conservative strategy', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'preferred strategy'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'preserve capital first',
            undefined,
            false,
            'preferred strategy',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.warnings.length).toBeGreaterThan(0);
      });

      it('should detect "low risk" as conservative strategy', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'investment strategy'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'low risk investments only',
            undefined,
            false,
            'investment strategy',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.warnings.length).toBeGreaterThan(0);
      });

      it('should not warn for non-Aggressive profiles', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'investment strategy'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'conservative',
            undefined,
            false,
            'investment strategy',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.BALANCED,
        );

        expect(result.warnings).toHaveLength(0);
      });
    });

    describe('FR-3.6: Loss aversion + Aggressive = WARNING', () => {
      it('should add warning for "cut losses" response with Aggressive profile', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss reaction'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'I would cut losses immediately',
            undefined,
            false,
            'loss reaction',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(true);
        expect(result.warnings.length).toBeGreaterThan(0);
        expect(result.warnings[0]).toContain('losses');
      });

      it('should detect "sell" as loss aversion', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'market decline response'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'sell everything',
            undefined,
            false,
            'market decline response',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.warnings.length).toBeGreaterThan(0);
      });

      it('should detect "exit" as loss aversion', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss reaction'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'exit the market',
            undefined,
            false,
            'loss reaction',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.warnings.length).toBeGreaterThan(0);
      });

      it('should detect "withdraw" as loss aversion', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss reaction'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'withdraw my investments',
            undefined,
            false,
            'loss reaction',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.warnings.length).toBeGreaterThan(0);
      });
    });

    describe('combined scenarios', () => {
      it('should accumulate multiple warnings', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'investment strategy'),
          createQuestion('q2', [], false, 'loss reaction'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'conservative approach',
            undefined,
            false,
            'investment strategy',
          ),
          createAnswer(
            'q2',
            'sell immediately',
            undefined,
            false,
            'loss reaction',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(2);
      });

      it('should return valid with no warnings for consistent answers', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'investment strategy'),
          createQuestion('q2', [], false, 'loss reaction'),
        ];
        const answers: AnswerWithContext[] = [
          createAnswer(
            'q1',
            'aggressive growth',
            undefined,
            false,
            'investment strategy',
          ),
          createAnswer(
            'q2',
            'hold and buy more',
            undefined,
            false,
            'loss reaction',
          ),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(0);
      });

      it('should use question name from question when not in answer', () => {
        const questions: QuestionWithName[] = [
          createQuestion('q1', [], false, 'loss tolerance'),
        ];
        const answers: AnswerWithContext[] = [
          { questionId: 'q1', value: 'no' }, // No questionName in answer
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(false); // Should detect via question name lookup
      });

      it('should handle empty answers gracefully', () => {
        const questions: QuestionWithName[] = [];
        const answers: AnswerWithContext[] = [];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(0);
      });

      it('should handle answers without matching questions', () => {
        const questions: QuestionWithName[] = [];
        const answers: AnswerWithContext[] = [
          createAnswer('q999', 'some value'),
        ];

        const result = ScoringService.validateConsistency(
          answers,
          questions,
          RiskProfileType.AGGRESSIVE,
        );

        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(0);
      });
    });
  });
});

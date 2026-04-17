import { RiskProfile, RiskProfileType } from '../value-objects/risk-profile.vo';

/**
 * Result of consistency validation
 */
export interface ConsistencyResult {
  /** Whether the profile selection is valid (no hard blocks) */
  valid: boolean;
  /** Error message if validation failed */
  error?: string;
  /** Warnings about potential inconsistencies (user can still proceed) */
  warnings: string[];
}

/**
 * Extended question info for consistency checking
 */
export interface QuestionWithName extends QuestionWithOptions {
  name?: string;
}

/**
 * Extended answer info with question name
 */
export interface AnswerWithContext extends AnswerInput {
  questionName?: string;
}

export interface AnswerInput {
  questionId: string;
  value: string;
  score?: number;
  isConfirmation?: boolean;
}

export interface QuestionWithOptions {
  id: string;
  isConfirmation?: boolean;
  answerOptions?: {
    value: string;
    score?: number;
  }[];
}

/**
 * Scoring Service - Domain Service
 *
 * Handles the calculation of risk profile scores based on questionnaire answers.
 *
 * Scoring Rules:
 * 1. Sum all scores from scored questions (Q1-Q11)
 * 2. If any confirmation question (CQ1 or CQ2) is answered "yes",
 *    the profile is overridden to Conservative regardless of score
 * 3. Score ranges:
 *    - 0-30: Aggressive
 *    - 31-47: Balanced
 *    - 48+: Conservative
 */
export class ScoringService {
  /**
   * Calculate the risk profile from a set of answers
   */
  static calculateRiskProfile(
    answers: AnswerInput[],
    questions: QuestionWithOptions[],
  ): RiskProfile {
    // Check for confirmation question overrides
    const hasConfirmationOverride = ScoringService.hasConfirmationOverride(
      answers,
      questions,
    );

    // Calculate the total score
    const totalScore = ScoringService.calculateTotalScore(answers, questions);

    // If confirmation questions trigger override, return Conservative profile
    if (hasConfirmationOverride) {
      return RiskProfile.createOverriddenConservative(totalScore);
    }

    // Otherwise, return profile based on score
    return RiskProfile.fromScore(totalScore);
  }

  /**
   * Calculate the total score from all answers
   */
  static calculateTotalScore(
    answers: AnswerInput[],
    questions: QuestionWithOptions[],
  ): number {
    let totalScore = 0;

    for (const answer of answers) {
      const question = questions.find((q) => q.id === answer.questionId);

      // Skip if question not found or is a confirmation question
      if (!question || question.isConfirmation) {
        continue;
      }

      // Find the score for this answer
      const score = ScoringService.getScoreForAnswer(answer, question);
      totalScore += score;
    }

    return totalScore;
  }

  /**
   * Get the score for a single answer
   */
  private static getScoreForAnswer(
    answer: AnswerInput,
    question: QuestionWithOptions,
  ): number {
    // If answer already has a score attached, use it
    if (answer.score !== undefined) {
      return answer.score;
    }

    // Otherwise, look up the score from question options
    if (!question.answerOptions) {
      return 0;
    }

    const option = question.answerOptions.find(
      (opt) => opt.value === answer.value,
    );

    return option?.score ?? 0;
  }

  /**
   * Check if any confirmation question triggers an override to Conservative
   */
  static hasConfirmationOverride(
    answers: AnswerInput[],
    questions: QuestionWithOptions[],
  ): boolean {
    // Find all confirmation questions
    const confirmationQuestions = questions.filter((q) => q.isConfirmation);

    // Check if any confirmation question is answered "yes"
    for (const confirmQ of confirmationQuestions) {
      const answer = answers.find((a) => a.questionId === confirmQ.id);

      if (answer && ScoringService.isYesAnswer(answer.value)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if an answer value represents "yes"
   */
  private static isYesAnswer(value: string): boolean {
    const normalizedValue = value.toLowerCase().trim();
    return normalizedValue === 'yes' || normalizedValue === 'true';
  }

  /**
   * Validate that all required questions have been answered
   */
  static validateRequiredAnswers(
    answers: AnswerInput[],
    requiredQuestionIds: string[],
  ): { isValid: boolean; missingIds: string[] } {
    const answeredIds = new Set(answers.map((a) => a.questionId));
    const missingIds = requiredQuestionIds.filter((id) => !answeredIds.has(id));

    return {
      isValid: missingIds.length === 0,
      missingIds,
    };
  }

  /**
   * Calculate maximum possible score for a set of questions
   */
  static calculateMaxPossibleScore(questions: QuestionWithOptions[]): number {
    let maxScore = 0;

    for (const question of questions) {
      // Skip confirmation questions (they don't contribute to score)
      if (question.isConfirmation || !question.answerOptions) {
        continue;
      }

      // Get maximum score option for this question
      const maxOptionScore = Math.max(
        ...question.answerOptions.map((opt) => opt.score ?? 0),
      );

      maxScore += maxOptionScore;
    }

    return maxScore;
  }

  /**
   * Calculate minimum possible score for a set of questions
   */
  static calculateMinPossibleScore(questions: QuestionWithOptions[]): number {
    let minScore = 0;

    for (const question of questions) {
      // Skip confirmation questions (they don't contribute to score)
      if (question.isConfirmation || !question.answerOptions) {
        continue;
      }

      // Get minimum score option for this question
      const scores = question.answerOptions
        .map((opt) => opt.score ?? 0)
        .filter((s) => s > 0);

      if (scores.length > 0) {
        minScore += Math.min(...scores);
      }
    }

    return minScore;
  }

  /**
   * Validate consistency between questionnaire answers and the resulting risk profile.
   *
   * Consistency Rules (FR-3.x):
   * - FR-3.2: "Cannot afford losses" + Aggressive profile = BLOCK
   * - FR-3.3: Conservative strategy selection + Aggressive profile = WARNING
   * - FR-3.6: "Cut losses" reaction + Aggressive profile = WARNING
   *
   * @param answers Answers with question context
   * @param questions Questions with names
   * @param profileType The calculated risk profile type
   */
  static validateConsistency(
    answers: AnswerWithContext[],
    questions: QuestionWithName[],
    profileType: RiskProfileType,
  ): ConsistencyResult {
    const answerByQuestionName = ScoringService.buildAnswerLookup(
      answers,
      questions,
    );

    const blockResult = ScoringService.checkLossToleranceBlock(
      answerByQuestionName,
      profileType,
    );
    if (blockResult) return blockResult;

    const warnings =
      profileType === RiskProfileType.AGGRESSIVE
        ? ScoringService.collectAggressiveWarnings(answerByQuestionName)
        : [];

    return { valid: true, warnings };
  }

  private static buildAnswerLookup(
    answers: AnswerWithContext[],
    questions: QuestionWithName[],
  ): Map<string, string> {
    const lookup = new Map<string, string>();
    for (const answer of answers) {
      const question = questions.find((q) => q.id === answer.questionId);
      const name = answer.questionName ?? question?.name;
      if (name) {
        lookup.set(name.toLowerCase(), answer.value.toLowerCase());
      }
    }
    return lookup;
  }

  private static checkLossToleranceBlock(
    answerLookup: Map<string, string>,
    profileType: RiskProfileType,
  ): ConsistencyResult | null {
    const lossToleranceAnswer =
      answerLookup.get('loss tolerance') ??
      answerLookup.get('loss affordability');

    if (
      lossToleranceAnswer &&
      ScoringService.indicatesCannotAffordLoss(lossToleranceAnswer) &&
      profileType === RiskProfileType.AGGRESSIVE
    ) {
      return {
        valid: false,
        error:
          'Cannot select Aggressive profile when indicating you cannot afford investment losses',
        warnings: [],
      };
    }

    return null;
  }

  private static collectAggressiveWarnings(
    answerLookup: Map<string, string>,
  ): string[] {
    const warnings: string[] = [];

    const strategyAnswer =
      answerLookup.get('investment strategy') ??
      answerLookup.get('preferred strategy');
    if (
      strategyAnswer &&
      ScoringService.indicatesConservativeStrategy(strategyAnswer)
    ) {
      warnings.push(
        'Your investment strategy preference suggests a more conservative approach',
      );
    }

    const lossReactionAnswer =
      answerLookup.get('loss reaction') ??
      answerLookup.get('market decline response');
    if (
      lossReactionAnswer &&
      ScoringService.indicatesLossAversion(lossReactionAnswer)
    ) {
      warnings.push(
        'Your reaction to losses suggests lower risk tolerance than an Aggressive profile',
      );
    }

    return warnings;
  }

  /**
   * Check if an answer indicates the user cannot afford to lose money
   */
  private static indicatesCannotAffordLoss(value: string): boolean {
    const normalized = value.toLowerCase();
    return (
      normalized.includes('cannot afford') ||
      normalized.includes("can't afford") ||
      normalized.includes('no') ||
      normalized === 'true' || // For confirmation questions
      normalized === 'yes' // For "Can you NOT afford losses?" type questions
    );
  }

  /**
   * Check if an answer indicates a conservative investment strategy preference
   */
  private static indicatesConservativeStrategy(value: string): boolean {
    const normalized = value.toLowerCase();
    return (
      normalized.includes('conservative') ||
      normalized.includes('preserve capital') ||
      normalized.includes('low risk') ||
      normalized.includes('safe')
    );
  }

  /**
   * Check if an answer indicates loss aversion behavior
   */
  private static indicatesLossAversion(value: string): boolean {
    const normalized = value.toLowerCase();
    return (
      normalized.includes('sell') ||
      normalized.includes('cut losses') ||
      normalized.includes('exit') ||
      normalized.includes('withdraw')
    );
  }
}

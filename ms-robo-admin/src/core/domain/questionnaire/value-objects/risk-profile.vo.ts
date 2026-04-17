import { ValueObject } from '@core/domain/shared';

export enum RiskProfileType {
  AGGRESSIVE = 'AGGRESSIVE',
  BALANCED = 'BALANCED',
  CONSERVATIVE = 'CONSERVATIVE',
}

interface RiskProfileProps {
  type: RiskProfileType;
  score: number;
  isOverridden: boolean;
}

/**
 * Risk Profile Value Object
 *
 * Represents a calculated risk profile based on questionnaire answers.
 * Scoring:
 * - 30 points or less: Aggressive
 * - 31-47 points: Balanced
 * - 48 points or more: Conservative
 *
 * Note: Confirmation questions can override the score-based profile
 * to Conservative if the user answers "yes" to either question.
 */
export class RiskProfile extends ValueObject<RiskProfileProps> {
  private static readonly AGGRESSIVE_MAX_SCORE = 30;
  private static readonly BALANCED_MAX_SCORE = 47;

  private constructor(props: RiskProfileProps) {
    super(props);
  }

  get type(): RiskProfileType {
    return this.props.type;
  }

  get score(): number {
    return this.props.score;
  }

  get isOverridden(): boolean {
    return this.props.isOverridden;
  }

  get name(): string {
    switch (this.props.type) {
      case RiskProfileType.AGGRESSIVE:
        return 'Aggressive';
      case RiskProfileType.BALANCED:
        return 'Balanced';
      case RiskProfileType.CONSERVATIVE:
        return 'Conservative';
      default:
        return 'Unknown';
    }
  }

  get description(): string {
    switch (this.props.type) {
      case RiskProfileType.AGGRESSIVE:
        return 'An Aggressive Investor is prepared to accept higher risks in order to obtain greater investment returns with a potential to lose all or more of his capital. An Aggressive Investor is comfortable with investments that are more volatile and bear a higher risk of loss of capital. An Aggressive Investor has a high appetite for speculative trading.';
      case RiskProfileType.BALANCED:
        return 'A Balanced Investor seeks a mixture of capital growth and regular income from his investments. A Balanced Investor is therefore prepared to accept moderate amounts of risk to earn moderate potential returns. A Balanced Investor accepts that there is a real potential to lose at least part of his capital in seeking moderate returns. A Balanced Investor appreciates that there will be, even in times of stability, occasional periods of volatility and risk of loss of capital. A Balanced Investor may engage in speculative trading from time to time and particularly accepts that when times are uncertain, trading is more likely to be regarded as more inherently speculative.';
      case RiskProfileType.CONSERVATIVE:
        return 'A Conservative Investor primarily seeks capital preservation, and a safe and regular income is a priority over capital growth. A Conservative Investor should seriously consider whether he should be putting his money in investments other than in fixed deposits.';
      default:
        return 'Unknown risk profile type.';
    }
  }

  /**
   * Create a risk profile from a calculated score
   */
  static fromScore(score: number): RiskProfile {
    const type = RiskProfile.determineTypeFromScore(score);
    return new RiskProfile({
      type,
      score,
      isOverridden: false,
    });
  }

  /**
   * Create a risk profile that has been overridden to Conservative
   * (due to confirmation questions being answered "yes")
   */
  static createOverriddenConservative(originalScore: number): RiskProfile {
    return new RiskProfile({
      type: RiskProfileType.CONSERVATIVE,
      score: originalScore,
      isOverridden: true,
    });
  }

  /**
   * Determine the risk profile type based on the score
   */
  private static determineTypeFromScore(score: number): RiskProfileType {
    if (score <= RiskProfile.AGGRESSIVE_MAX_SCORE) {
      return RiskProfileType.AGGRESSIVE;
    } else if (score <= RiskProfile.BALANCED_MAX_SCORE) {
      return RiskProfileType.BALANCED;
    } else {
      return RiskProfileType.CONSERVATIVE;
    }
  }

  /**
   * Check if a score falls within the Aggressive range
   */
  static isAggressiveScore(score: number): boolean {
    return score <= RiskProfile.AGGRESSIVE_MAX_SCORE;
  }

  /**
   * Check if a score falls within the Balanced range
   */
  static isBalancedScore(score: number): boolean {
    return (
      score > RiskProfile.AGGRESSIVE_MAX_SCORE &&
      score <= RiskProfile.BALANCED_MAX_SCORE
    );
  }

  /**
   * Check if a score falls within the Conservative range
   */
  static isConservativeScore(score: number): boolean {
    return score > RiskProfile.BALANCED_MAX_SCORE;
  }
}

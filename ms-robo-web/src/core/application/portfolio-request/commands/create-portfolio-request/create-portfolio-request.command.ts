import { RiskProfileInfo } from '@persistence/entities/account/account-request.entity';

/**
 * Command to create a portfolio request from a questionnaire submission.
 * This is used for user-initiated portfolio assignment/change requests.
 */
export class CreatePortfolioRequestCommand {
  constructor(
    /**
     * The user ID who submitted the questionnaire
     */
    public readonly userId: string,
    /**
     * The account ID for which the portfolio request is being made
     */
    public readonly accountId: string,
    /**
     * The questionnaire submission ID
     */
    public readonly submissionId: string,
    /**
     * Risk profile calculated from questionnaire answers
     */
    public readonly riskProfile: RiskProfileInfo,
    /**
     * Current portfolio ID (null for initial assignment)
     */
    public readonly currentPortfolioId: string | null,
    /**
     * Suggested portfolio ID based on risk profile
     */
    public readonly suggestedPortfolioId: string,
    /**
     * User who created the request (for audit)
     */
    public readonly createdBy: string,
    /**
     * IP address (for audit)
     */
    public readonly createdIp?: string,
  ) {}
}

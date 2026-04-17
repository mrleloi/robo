/**
 * Answer data for the questionnaire
 */
export interface AnswerData {
  questionId: string;
  answer: string;
}

/**
 * Command to create an admin-initiated portfolio change request.
 * This request requires user confirmation before being auto-approved.
 */
export class CreateAdminPortfolioRequestCommand {
  constructor(
    /**
     * The admin/trader user ID who is initiating the request
     */
    public readonly adminId: string,
    /**
     * The target user ID whose portfolio will be changed
     */
    public readonly targetUserId: string,
    /**
     * The account ID for which the portfolio change is being requested
     */
    public readonly accountId: string,
    /**
     * The current portfolio ID (used to find the submission)
     */
    public readonly portfolioId: string,
    /**
     * The suggested portfolio ID to assign
     */
    public readonly suggestedPortfolioId: string,
    /**
     * Reason for the portfolio change request
     */
    public readonly reason: string,
    /**
     * New answers for the questionnaire
     */
    public readonly answers: AnswerData[],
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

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
     * The current portfolio ID (used to find the submission)
     */
    public readonly portfolioId: string,
    /**
     * The suggested portfolio ID to assign (optional if suggestedRiskLevel provided)
     */
    public readonly suggestedPortfolioId: string | undefined,
    /**
     * The suggested risk level (low/medium/high). Backend will find appropriate portfolio.
     */
    public readonly suggestedRiskLevel: string | undefined,
    /**
     * Reason for the portfolio change request
     */
    public readonly reason: string,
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

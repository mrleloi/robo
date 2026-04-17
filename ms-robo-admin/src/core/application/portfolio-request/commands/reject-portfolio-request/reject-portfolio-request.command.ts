/**
 * Command to reject a portfolio request.
 * Used by admin/trader to reject user-initiated requests.
 */
export class RejectPortfolioRequestCommand {
  constructor(
    /**
     * The ID of the portfolio request to reject
     */
    public readonly requestId: string,
    /**
     * The admin/trader user ID who is rejecting
     */
    public readonly rejectedById: string,
    /**
     * Reason for rejection
     */
    public readonly reason: string,
    /**
     * User who rejected (for audit)
     */
    public readonly rejectedBy: string,
    /**
     * IP address (for audit)
     */
    public readonly rejectedIp?: string,
  ) {}
}

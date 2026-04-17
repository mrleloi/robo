/**
 * Command to approve a portfolio request.
 * Used by admin/trader to approve user-initiated requests.
 */
export class ApprovePortfolioRequestCommand {
  constructor(
    /**
     * The ID of the portfolio request to approve
     */
    public readonly requestId: string,
    /**
     * The admin/trader user ID who is approving
     */
    public readonly approverId: string,
    /**
     * User who approved (for audit)
     */
    public readonly approvedBy: string,
    /**
     * IP address (for audit)
     */
    public readonly approvedIp?: string,
  ) {}
}

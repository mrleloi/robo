/**
 * Command to cancel a portfolio request.
 * Can be used by the requester or admin to cancel a pending request.
 */
export class CancelPortfolioRequestCommand {
  constructor(
    /**
     * The ID of the portfolio request to cancel
     */
    public readonly requestId: string,
    /**
     * The user ID who is cancelling
     */
    public readonly cancelledById: number,
    /**
     * Reason for cancellation (optional)
     */
    public readonly reason?: string,
    /**
     * User who cancelled (for audit)
     */
    public readonly cancelledBy?: string,
    /**
     * IP address (for audit)
     */
    public readonly cancelledIp?: string,
  ) {}
}

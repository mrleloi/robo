/**
 * Command for user to confirm an admin-initiated portfolio change request.
 * Upon confirmation, the request is auto-approved and moves to processing.
 */
export class ConfirmPortfolioRequestCommand {
  constructor(
    /**
     * The ID of the portfolio request to confirm
     */
    public readonly requestId: string,
    /**
     * The user ID who is confirming (must be the target user)
     */
    public readonly userId: string,
    /**
     * User who confirmed (for audit)
     */
    public readonly confirmedBy: string,
    /**
     * IP address (for audit)
     */
    public readonly confirmedIp?: string,
  ) {}
}

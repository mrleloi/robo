/**
 * Command for a TR to create a portfolio change request
 * for an account they manage. The request starts in
 * PENDING_USER_CONFIRMATION status (client must approve).
 */
export class CreateTrPortfolioRequestCommand {
  constructor(
    /** The authenticated user's ID */
    public readonly userId: string,
    /** The account to create the request for */
    public readonly accountId: string,
    /** The suggested portfolio ID */
    public readonly suggestedPortfolioId: string,
    /** Optional reason for the change */
    public readonly reason?: string,
    /** Audit: created by */
    public readonly createdBy?: string,
    /** Audit: created IP */
    public readonly createdIp?: string,
  ) {}
}

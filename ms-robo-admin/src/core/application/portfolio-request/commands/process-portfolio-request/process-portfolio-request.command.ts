/**
 * Command to process an approved portfolio request.
 * This actually assigns or changes the portfolio on the account.
 */
export class ProcessPortfolioRequestCommand {
  constructor(
    /**
     * The ID of the portfolio request to process
     */
    public readonly requestId: string,
    /**
     * User who is processing (for audit)
     */
    public readonly processedBy: string,
    /**
     * IP address (for audit)
     */
    public readonly processedIp?: string,
  ) {}
}

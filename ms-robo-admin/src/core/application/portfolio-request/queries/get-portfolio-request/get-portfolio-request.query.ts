/**
 * Query to get a single portfolio request by ID
 */
export class GetPortfolioRequestQuery {
  constructor(
    /**
     * Request ID (UUID)
     */
    public readonly id: string,
  ) {}
}

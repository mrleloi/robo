/**
 * Query to get pending approval requests (for admin/trader)
 */
export class GetPendingApprovalsQuery {
  constructor(
    /**
     * Page number (1-based)
     */
    public readonly page: number = 1,
    /**
     * Page size
     */
    public readonly limit: number = 20,
  ) {}
}

/**
 * Query to get pending user confirmations for admin-initiated requests
 */
export class GetPendingConfirmationsQuery {
  constructor(
    /**
     * The user ID to get pending confirmations for
     */
    public readonly userId: number,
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

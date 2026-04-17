/**
 * Query to get all TR codes for the authenticated TR user,
 * including account counts per code.
 */
export class GetTrCodesQuery {
  constructor(
    /**
     * The authenticated user's ID (linked to Agent via userId)
     */
    public readonly userId: string,
  ) {}
}

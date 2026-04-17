/**
 * Query to get all accounts accessible by the authenticated
 * TR user (via Agent -> TrCodes -> TrCodeAccounts -> Accounts).
 */
export class GetTrAccountsQuery {
  constructor(
    /**
     * The authenticated user's ID (linked to Agent via userId)
     */
    public readonly userId: string,
  ) {}
}

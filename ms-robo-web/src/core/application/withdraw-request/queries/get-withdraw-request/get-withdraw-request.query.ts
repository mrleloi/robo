/**
 * Query for getting a single withdraw request
 */
export class GetWithdrawRequestQuery {
  constructor(
    public readonly requestId: string,
    public readonly requesterId?: number, // Optional: for authorization check
  ) {}
}

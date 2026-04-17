/**
 * Query for getting a single funding request by ID
 */
export class GetFundingRequestQuery {
  constructor(
    public readonly requestId: string,
    public readonly userId?: string, // For authorization check
  ) {}
}

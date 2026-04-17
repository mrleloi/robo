/**
 * Query for listing pending funding approvals for admin
 */
export class GetPendingFundingApprovalsQuery {
  constructor(
    public readonly page: number = 1,
    public readonly limit: number = 10,
    public readonly sortBy: string = 'requestDate',
    public readonly sortOrder: 'ASC' | 'DESC' = 'ASC',
  ) {}
}

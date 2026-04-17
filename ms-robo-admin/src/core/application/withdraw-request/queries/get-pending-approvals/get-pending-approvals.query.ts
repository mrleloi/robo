/**
 * Query for getting pending approval requests
 */
export class GetPendingApprovalsQuery {
  constructor(
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly sortBy: string = 'requestDate',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
  ) {}
}

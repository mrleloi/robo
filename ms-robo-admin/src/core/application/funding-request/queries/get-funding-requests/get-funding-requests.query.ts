import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Query for listing funding requests for a user
 */
export class GetFundingRequestsQuery {
  constructor(
    public readonly userId?: string,
    public readonly accountId?: string,
    public readonly status?: AccountRequestStatus | AccountRequestStatus[],
    public readonly fromDate?: Date,
    public readonly toDate?: Date,
    public readonly page: number = 1,
    public readonly limit: number = 10,
    public readonly sortBy: string = 'requestDate',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
  ) {}
}

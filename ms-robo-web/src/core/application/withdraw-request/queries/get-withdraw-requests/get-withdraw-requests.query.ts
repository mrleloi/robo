import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

/**
 * Query for getting a list of withdraw requests
 */
export class GetWithdrawRequestsQuery {
  constructor(
    public readonly filters: {
      accountId?: string;
      requesterId?: string;
      requestType?: AccountRequestType;
      status?: AccountRequestStatus | AccountRequestStatus[];
      fromDate?: Date;
      toDate?: Date;
    },
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly sortBy: string = 'requestDate',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
  ) {}
}

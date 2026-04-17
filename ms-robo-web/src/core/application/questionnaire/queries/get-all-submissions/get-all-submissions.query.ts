import { IPaginationOptions } from '@shared/types/pagination.type';

export class GetAllSubmissionsQuery {
  constructor(
    public readonly questionGoal: string,
    public readonly paginationOptions?: IPaginationOptions,
    public readonly filterUserId?: string,
  ) {}
}

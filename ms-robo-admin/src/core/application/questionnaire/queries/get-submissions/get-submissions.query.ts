import { IPaginationOptions } from '@shared/types/pagination.type';

export class GetSubmissionsQuery {
  constructor(
    public readonly userId: string,
    public readonly questionGoal: string,
    public readonly paginationOptions?: IPaginationOptions,
  ) {}
}

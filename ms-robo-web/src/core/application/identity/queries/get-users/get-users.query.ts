import { IPaginationOptions } from '@shared/types/pagination.type';

export interface GetUsersFilterOptions {
  role?: string;
}

export interface GetUsersSortOptions {
  orderBy: string;
  order: 'ASC' | 'DESC';
}

export class GetUsersQuery {
  constructor(
    public readonly paginationOptions: IPaginationOptions,
    public readonly filterOptions?: GetUsersFilterOptions | null,
    public readonly sortOptions?: GetUsersSortOptions[] | null,
  ) {}
}

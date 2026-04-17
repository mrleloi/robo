import type { IPaginationOptions } from '@shared/types/pagination.type';

export interface GetAccountGroupsFilterOptions {
  category?: string;
  tradeSource?: string;
}

export interface GetAccountGroupsSortOptions {
  orderBy: string;
  order: 'ASC' | 'DESC';
}

export class GetAccountGroupsQuery {
  constructor(
    public readonly paginationOptions: IPaginationOptions,
    public readonly filterOptions?: GetAccountGroupsFilterOptions | null,
    public readonly sortOptions?: GetAccountGroupsSortOptions[] | null,
  ) {}
}

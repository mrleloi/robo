import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedQueryResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function applyPaginationAndSort<T extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<T>,
  alias: string,
  options?: PaginationOptions,
  defaultSortBy?: string,
): Promise<PaginatedQueryResult<T>> {
  const page = options?.page ?? 1;
  const limit = options?.limit ?? 20;
  const skip = (page - 1) * limit;
  const sortBy = options?.sortBy ?? defaultSortBy ?? 'createdAt';
  const sortOrder = options?.sortOrder ?? 'DESC';

  queryBuilder.orderBy(`${alias}.${sortBy}`, sortOrder);
  queryBuilder.skip(skip).take(limit);

  const [data, total] = await queryBuilder.getManyAndCount();

  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

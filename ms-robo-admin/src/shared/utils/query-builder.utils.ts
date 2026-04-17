import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import type {
  QueryOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';

export type { QueryOptions as PaginationOptions, PaginatedResult };

export async function applyPaginationAndSort<T extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<T>,
  alias: string,
  options?: QueryOptions,
  defaultSortBy?: string,
): Promise<PaginatedResult<T>> {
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

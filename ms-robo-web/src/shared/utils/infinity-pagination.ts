import { IPaginationOptions } from '@shared/types';
import { InfinityPaginationResponseDto } from '@shared/dto';

export const infinityPagination = <T>(
  data: T[],
  options: IPaginationOptions,
): InfinityPaginationResponseDto<T> => {
  return {
    data,
    hasNextPage: data.length === options.limit,
  };
};

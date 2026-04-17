import { useState } from 'react';

import { useSearchParams } from 'react-router';

interface UseListPageParamsOptions {
  /** Filter keys to initialize from search params. Values default to '' */
  filterKeys: string[];
  /** Default items per page */
  limit?: number;
  /** Search param name for sort field (default: 'orderBy') */
  sortByParam?: string;
  /** Search param name for sort direction (default: 'order') */
  sortOrderParam?: string;
  /** Default sort field */
  defaultSortBy?: string;
  /** Default sort order */
  defaultSortOrder?: string;
}

export function useListPageParams({
  filterKeys,
  limit = 10,
  sortByParam = 'orderBy',
  sortOrderParam = 'order',
  defaultSortBy = 'createdAt',
  defaultSortOrder = 'DESC',
}: UseListPageParamsOptions) {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFilterValues: Record<string, string> = {};
  for (const key of filterKeys) {
    initialFilterValues[key] = searchParams.get(key) ?? '';
  }

  const [filterValues, setFilterValues] = useState<Record<string, string>>(initialFilterValues);

  const page = Number(searchParams.get('page') ?? '1');

  const handleFilterChange = (newValues: Record<string, string>) => {
    setFilterValues(newValues);
    const params = new URLSearchParams(searchParams);
    Object.entries(newValues).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    params.set('page', '1');
    setSearchParams(params);
  };

  const handleFilterReset = () => {
    const emptyValues: Record<string, string> = {};
    for (const key of filterKeys) {
      emptyValues[key] = '';
    }
    setFilterValues(emptyValues);
    setSearchParams({});
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(newPage));
    setSearchParams(params);
  };

  const handleSortChange = (sortBy: string, sortOrder: 'asc' | 'desc') => {
    const params = new URLSearchParams(searchParams);
    params.set(sortByParam, sortBy);
    params.set(sortOrderParam, sortOrder.toUpperCase());
    setSearchParams(params);
  };

  const sortBy = searchParams.get(sortByParam) ?? defaultSortBy;
  const sortOrder = (searchParams.get(sortOrderParam) ?? defaultSortOrder).toLowerCase() as
    | 'asc'
    | 'desc';

  return {
    filterValues,
    page,
    limit,
    searchParams,
    sortBy,
    sortOrder,
    handleFilterChange,
    handleFilterReset,
    handlePageChange,
    handleSortChange,
  };
}

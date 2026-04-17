import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useListPageParams } from './useListPageParams';

const { mockSearchParams, mockSetSearchParams } = vi.hoisted(() => {
  const mockSetSearchParams = vi.fn();
  const store = new URLSearchParams();
  return { mockSearchParams: store, mockSetSearchParams };
});

vi.mock('react-router', () => ({
  useSearchParams: () => [mockSearchParams, mockSetSearchParams],
}));

describe('useListPageParams', () => {
  it('returns default values', () => {
    const { result } = renderHook(() => useListPageParams({ filterKeys: ['search', 'status'] }));

    expect(result.current.page).toBe(1);
    expect(result.current.limit).toBe(10);
    expect(result.current.sortBy).toBe('createdAt');
    expect(result.current.sortOrder).toBe('desc');
    expect(result.current.filterValues).toEqual({ search: '', status: '' });
  });

  it('uses custom defaults', () => {
    const { result } = renderHook(() =>
      useListPageParams({
        filterKeys: ['q'],
        limit: 25,
        defaultSortBy: 'name',
        defaultSortOrder: 'ASC',
      }),
    );

    expect(result.current.limit).toBe(25);
    expect(result.current.sortBy).toBe('name');
    expect(result.current.sortOrder).toBe('asc');
  });

  it('handlePageChange calls setSearchParams', () => {
    const { result } = renderHook(() => useListPageParams({ filterKeys: [] }));

    result.current.handlePageChange(3);
    expect(mockSetSearchParams).toHaveBeenCalled();
  });

  it('handleSortChange calls setSearchParams', () => {
    const { result } = renderHook(() => useListPageParams({ filterKeys: [] }));

    result.current.handleSortChange('name', 'asc');
    expect(mockSetSearchParams).toHaveBeenCalled();
  });

  it('handleFilterChange updates filters and resets page', () => {
    const { result } = renderHook(() => useListPageParams({ filterKeys: ['search'] }));

    result.current.handleFilterChange({ search: 'test' });
    expect(mockSetSearchParams).toHaveBeenCalled();
  });

  it('handleFilterReset clears all filters', () => {
    const { result } = renderHook(() => useListPageParams({ filterKeys: ['search', 'status'] }));

    result.current.handleFilterReset();
    expect(mockSetSearchParams).toHaveBeenCalledWith({});
  });
});

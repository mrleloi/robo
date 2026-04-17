import { infinityPagination } from '@shared/utils/infinity-pagination';

describe('infinityPagination', () => {
  describe('hasNextPage calculation', () => {
    it('should set hasNextPage to true when data length equals limit', () => {
      const data = [{ id: 1 }, { id: 2 }, { id: 3 }];
      const options = { page: 1, limit: 3 };

      const result = infinityPagination(data, options);

      expect(result.hasNextPage).toBe(true);
    });

    it('should set hasNextPage to false when data length is less than limit', () => {
      const data = [{ id: 1 }, { id: 2 }];
      const options = { page: 1, limit: 3 };

      const result = infinityPagination(data, options);

      expect(result.hasNextPage).toBe(false);
    });

    it('should set hasNextPage to false for empty data', () => {
      const data: any[] = [];
      const options = { page: 1, limit: 10 };

      const result = infinityPagination(data, options);

      expect(result.hasNextPage).toBe(false);
    });
  });

  describe('data pass-through', () => {
    it('should return the exact data array passed in', () => {
      const data = [
        { id: 1, name: 'Item 1' },
        { id: 2, name: 'Item 2' },
      ];
      const options = { page: 1, limit: 10 };

      const result = infinityPagination(data, options);

      expect(result.data).toBe(data);
      expect(result.data).toEqual(data);
    });

    it('should handle complex objects', () => {
      const data = [
        {
          id: 1,
          nested: { value: 'nested' },
          array: [1, 2, 3],
        },
      ];
      const options = { page: 1, limit: 5 };

      const result = infinityPagination(data, options);

      expect(result.data[0].nested.value).toBe('nested');
      expect(result.data[0].array).toEqual([1, 2, 3]);
    });
  });

  describe('pagination scenarios', () => {
    it('should work with first page that has more pages', () => {
      const data = Array.from({ length: 10 }, (_, i) => ({ id: i + 1 }));
      const options = { page: 1, limit: 10 };

      const result = infinityPagination(data, options);

      expect(result.data).toHaveLength(10);
      expect(result.hasNextPage).toBe(true);
    });

    it('should work with last page', () => {
      const data = Array.from({ length: 5 }, (_, i) => ({ id: i + 21 }));
      const options = { page: 3, limit: 10 };

      const result = infinityPagination(data, options);

      expect(result.data).toHaveLength(5);
      expect(result.hasNextPage).toBe(false);
    });

    it('should work with limit of 1', () => {
      const data = [{ id: 1 }];
      const options = { page: 1, limit: 1 };

      const result = infinityPagination(data, options);

      expect(result.hasNextPage).toBe(true);
    });

    it('should work with large limit', () => {
      const data = [{ id: 1 }];
      const options = { page: 1, limit: 1000 };

      const result = infinityPagination(data, options);

      expect(result.hasNextPage).toBe(false);
    });
  });
});

import { infinityPagination } from '@shared/utils/infinity-pagination';

describe('infinityPagination', () => {
  it('should return hasNextPage true when data length equals limit', () => {
    // Arrange
    const data = [1, 2, 3, 4, 5];
    const options = { page: 1, limit: 5 };

    // Act
    const result = infinityPagination(data, options);

    // Assert
    expect(result).toEqual({
      data: [1, 2, 3, 4, 5],
      hasNextPage: true,
    });
  });

  it('should return hasNextPage false when data length is less than limit', () => {
    // Arrange
    const data = [1, 2, 3];
    const options = { page: 1, limit: 5 };

    // Act
    const result = infinityPagination(data, options);

    // Assert
    expect(result).toEqual({
      data: [1, 2, 3],
      hasNextPage: false,
    });
  });

  it('should return hasNextPage false when data is empty', () => {
    // Arrange
    const data: number[] = [];
    const options = { page: 1, limit: 10 };

    // Act
    const result = infinityPagination(data, options);

    // Assert
    expect(result).toEqual({
      data: [],
      hasNextPage: false,
    });
  });

  it('should work with object data', () => {
    // Arrange
    const data = [
      { id: 1, name: 'Item 1' },
      { id: 2, name: 'Item 2' },
    ];
    const options = { page: 1, limit: 2 };

    // Act
    const result = infinityPagination(data, options);

    // Assert
    expect(result.hasNextPage).toBe(true);
    expect(result.data).toEqual(data);
  });

  it('should handle different page values', () => {
    // Arrange
    const data = [1, 2];
    const options = { page: 3, limit: 2 };

    // Act
    const result = infinityPagination(data, options);

    // Assert
    expect(result.hasNextPage).toBe(true);
    expect(result.data).toEqual(data);
  });

  it('should handle limit of 1', () => {
    // Arrange
    const data = [{ id: 1 }];
    const options = { page: 1, limit: 1 };

    // Act
    const result = infinityPagination(data, options);

    // Assert
    expect(result.hasNextPage).toBe(true);
  });
});

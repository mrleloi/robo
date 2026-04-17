import { AnonymousStrategy } from '@infrastructure/external/passport/anonymous.strategy';

describe('AnonymousStrategy', () => {
  let strategy: AnonymousStrategy;

  beforeEach(() => {
    strategy = new AnonymousStrategy();
  });

  describe('validate', () => {
    it('should return the request object', () => {
      // Arrange
      const mockPayload = { some: 'data' };
      const mockRequest = { headers: {}, body: {} };

      // Act
      const result = strategy.validate(mockPayload, mockRequest);

      // Assert
      expect(result).toBe(mockRequest);
    });

    it('should handle null payload', () => {
      // Arrange
      const mockRequest = { id: 'request-123' };

      // Act
      const result = strategy.validate(null, mockRequest);

      // Assert
      expect(result).toBe(mockRequest);
    });

    it('should handle undefined payload', () => {
      // Arrange
      const mockRequest = { id: 'request-456' };

      // Act
      const result = strategy.validate(undefined, mockRequest);

      // Assert
      expect(result).toBe(mockRequest);
    });
  });
});

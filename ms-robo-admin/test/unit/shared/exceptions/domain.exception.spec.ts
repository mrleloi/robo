import {
  DomainException,
  EntityNotFoundException,
  BusinessRuleViolationException,
  InvalidDomainDataException,
} from '@shared/exceptions/domain.exception';

// Create a concrete class for testing the abstract DomainException
class TestDomainException extends DomainException {
  constructor(message: string, code?: string) {
    super(message, code);
  }
}

describe('DomainException', () => {
  describe('constructor', () => {
    it('should create exception with message and default code', () => {
      // Act
      const exception = new TestDomainException('Test error');

      // Assert
      expect(exception.message).toBe('Test error');
      expect(exception.code).toBe('TestDomainException');
      expect(exception.name).toBe('TestDomainException');
      expect(exception.timestamp).toBeInstanceOf(Date);
    });

    it('should create exception with custom code', () => {
      // Act
      const exception = new TestDomainException('Test error', 'CUSTOM_CODE');

      // Assert
      expect(exception.code).toBe('CUSTOM_CODE');
    });

    it('should be instance of Error', () => {
      const exception = new TestDomainException('Test error');
      expect(exception).toBeInstanceOf(Error);
    });
  });
});

describe('EntityNotFoundException', () => {
  it('should create with entity name and identifier', () => {
    // Act
    const exception = new EntityNotFoundException('User', '123');

    // Assert
    expect(exception.message).toBe("User with identifier '123' was not found");
    expect(exception.code).toBe('ENTITY_NOT_FOUND');
  });

  it('should create with entity name only', () => {
    // Act
    const exception = new EntityNotFoundException('User');

    // Assert
    expect(exception.message).toBe('User was not found');
    expect(exception.code).toBe('ENTITY_NOT_FOUND');
  });

  it('should handle number identifier', () => {
    // Act
    const exception = new EntityNotFoundException('Order', 42);

    // Assert
    expect(exception.message).toBe("Order with identifier '42' was not found");
  });
});

describe('BusinessRuleViolationException', () => {
  it('should create with message', () => {
    // Act
    const exception = new BusinessRuleViolationException(
      'Cannot delete active user',
    );

    // Assert
    expect(exception.message).toBe('Cannot delete active user');
    expect(exception.code).toBe('BUSINESS_RULE_VIOLATION');
    expect(exception).toBeInstanceOf(DomainException);
  });
});

describe('InvalidDomainDataException', () => {
  it('should create with message and errors', () => {
    // Arrange
    const errors = { email: 'Invalid email format', age: 'Must be positive' };

    // Act
    const exception = new InvalidDomainDataException(
      'Validation failed',
      errors,
    );

    // Assert
    expect(exception.message).toBe('Validation failed');
    expect(exception.code).toBe('INVALID_DOMAIN_DATA');
    expect(exception.errors).toEqual(errors);
  });

  it('should create with message only and default to empty errors', () => {
    // Act
    const exception = new InvalidDomainDataException('Validation failed');

    // Assert
    expect(exception.message).toBe('Validation failed');
    expect(exception.errors).toEqual({});
  });
});

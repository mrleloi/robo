import {
  ApplicationException,
  AuthenticationException,
  AuthorizationException,
  ConflictException,
  ValidationException,
} from '@shared/exceptions/application.exception';

// Create a concrete class for testing the abstract ApplicationException
class TestApplicationException extends ApplicationException {
  constructor(message: string, code?: string) {
    super(message, code);
  }
}

describe('ApplicationException', () => {
  describe('constructor', () => {
    it('should create exception with message and default code', () => {
      // Act
      const exception = new TestApplicationException('Test error');

      // Assert
      expect(exception.message).toBe('Test error');
      expect(exception.code).toBe('TestApplicationException');
      expect(exception.name).toBe('TestApplicationException');
      expect(exception.timestamp).toBeInstanceOf(Date);
    });

    it('should create exception with custom code', () => {
      // Act
      const exception = new TestApplicationException(
        'Test error',
        'CUSTOM_CODE',
      );

      // Assert
      expect(exception.code).toBe('CUSTOM_CODE');
    });

    it('should be instance of Error', () => {
      const exception = new TestApplicationException('Test error');
      expect(exception).toBeInstanceOf(Error);
    });
  });
});

describe('AuthenticationException', () => {
  it('should create with default message', () => {
    // Act
    const exception = new AuthenticationException();

    // Assert
    expect(exception.message).toBe('Authentication failed');
    expect(exception.code).toBe('AUTHENTICATION_FAILED');
  });

  it('should create with custom message', () => {
    // Act
    const exception = new AuthenticationException('Invalid token');

    // Assert
    expect(exception.message).toBe('Invalid token');
    expect(exception.code).toBe('AUTHENTICATION_FAILED');
  });
});

describe('AuthorizationException', () => {
  it('should create with default message', () => {
    // Act
    const exception = new AuthorizationException();

    // Assert
    expect(exception.message).toBe('Not authorized to perform this action');
    expect(exception.code).toBe('NOT_AUTHORIZED');
  });

  it('should create with custom message', () => {
    // Act
    const exception = new AuthorizationException('Insufficient permissions');

    // Assert
    expect(exception.message).toBe('Insufficient permissions');
    expect(exception.code).toBe('NOT_AUTHORIZED');
  });
});

describe('ConflictException', () => {
  it('should create with resource and identifier', () => {
    // Act
    const exception = new ConflictException('User', 'johndoe');

    // Assert
    expect(exception.message).toBe(
      "User with identifier 'johndoe' already exists",
    );
    expect(exception.code).toBe('RESOURCE_CONFLICT');
  });

  it('should create with resource only', () => {
    // Act
    const exception = new ConflictException('User');

    // Assert
    expect(exception.message).toBe('User already exists');
    expect(exception.code).toBe('RESOURCE_CONFLICT');
  });
});

describe('ValidationException', () => {
  it('should create with errors', () => {
    // Arrange
    const errors = {
      email: ['Invalid email format', 'Email is required'],
      password: ['Password too short'],
    };

    // Act
    const exception = new ValidationException(errors);

    // Assert
    expect(exception.message).toBe('Validation failed');
    expect(exception.code).toBe('VALIDATION_FAILED');
    expect(exception.errors).toEqual(errors);
  });

  it('should create with empty errors', () => {
    // Act
    const exception = new ValidationException({});

    // Assert
    expect(exception.errors).toEqual({});
  });
});

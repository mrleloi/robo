import {
  ApplicationException,
  AuthenticationException,
  AuthorizationException,
  ConflictException,
  ValidationException,
} from '@shared/exceptions/application.exception';

describe('ApplicationException', () => {
  class TestApplicationException extends ApplicationException {
    constructor(message: string, code?: string) {
      super(message, code);
    }
  }

  describe('constructor', () => {
    it('should set message correctly', () => {
      const exception = new TestApplicationException('Test error message');

      expect(exception.message).toBe('Test error message');
    });

    it('should set name to constructor name', () => {
      const exception = new TestApplicationException('Test error');

      expect(exception.name).toBe('TestApplicationException');
    });

    it('should set code to provided value', () => {
      const exception = new TestApplicationException(
        'Test error',
        'CUSTOM_CODE',
      );

      expect(exception.code).toBe('CUSTOM_CODE');
    });

    it('should default code to constructor name when not provided', () => {
      const exception = new TestApplicationException('Test error');

      expect(exception.code).toBe('TestApplicationException');
    });

    it('should set timestamp to current date', () => {
      const beforeCreate = new Date();
      const exception = new TestApplicationException('Test error');
      const afterCreate = new Date();

      expect(exception.timestamp.getTime()).toBeGreaterThanOrEqual(
        beforeCreate.getTime(),
      );
      expect(exception.timestamp.getTime()).toBeLessThanOrEqual(
        afterCreate.getTime(),
      );
    });

    it('should be instance of Error', () => {
      const exception = new TestApplicationException('Test error');

      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(ApplicationException);
    });
  });
});

describe('AuthenticationException', () => {
  describe('constructor', () => {
    it('should use default message when not provided', () => {
      const exception = new AuthenticationException();

      expect(exception.message).toBe('Authentication failed');
    });

    it('should use provided message', () => {
      const exception = new AuthenticationException('Invalid token');

      expect(exception.message).toBe('Invalid token');
    });

    it('should set code to AUTHENTICATION_FAILED', () => {
      const exception = new AuthenticationException();

      expect(exception.code).toBe('AUTHENTICATION_FAILED');
    });

    it('should be instance of ApplicationException', () => {
      const exception = new AuthenticationException();

      expect(exception).toBeInstanceOf(ApplicationException);
    });
  });
});

describe('AuthorizationException', () => {
  describe('constructor', () => {
    it('should use default message when not provided', () => {
      const exception = new AuthorizationException();

      expect(exception.message).toBe('Not authorized to perform this action');
    });

    it('should use provided message', () => {
      const exception = new AuthorizationException('Insufficient permissions');

      expect(exception.message).toBe('Insufficient permissions');
    });

    it('should set code to NOT_AUTHORIZED', () => {
      const exception = new AuthorizationException();

      expect(exception.code).toBe('NOT_AUTHORIZED');
    });

    it('should be instance of ApplicationException', () => {
      const exception = new AuthorizationException();

      expect(exception).toBeInstanceOf(ApplicationException);
    });
  });
});

describe('ConflictException', () => {
  describe('constructor', () => {
    it('should create message with resource and identifier', () => {
      const exception = new ConflictException('User', 'john@example.com');

      expect(exception.message).toBe(
        "User with identifier 'john@example.com' already exists",
      );
    });

    it('should create message with just resource when identifier not provided', () => {
      const exception = new ConflictException('User');

      expect(exception.message).toBe('User already exists');
    });

    it('should set code to RESOURCE_CONFLICT', () => {
      const exception = new ConflictException('User');

      expect(exception.code).toBe('RESOURCE_CONFLICT');
    });

    it('should be instance of ApplicationException', () => {
      const exception = new ConflictException('User');

      expect(exception).toBeInstanceOf(ApplicationException);
    });
  });
});

describe('ValidationException', () => {
  describe('constructor', () => {
    it('should set default validation message', () => {
      const exception = new ValidationException({ email: ['Invalid format'] });

      expect(exception.message).toBe('Validation failed');
    });

    it('should set code to VALIDATION_FAILED', () => {
      const exception = new ValidationException({});

      expect(exception.code).toBe('VALIDATION_FAILED');
    });

    it('should store errors object', () => {
      const errors = {
        email: ['Invalid format', 'Already taken'],
        password: ['Too short'],
      };
      const exception = new ValidationException(errors);

      expect(exception.errors).toEqual(errors);
    });

    it('should handle empty errors', () => {
      const exception = new ValidationException({});

      expect(exception.errors).toEqual({});
    });

    it('should be instance of ApplicationException', () => {
      const exception = new ValidationException({});

      expect(exception).toBeInstanceOf(ApplicationException);
    });
  });
});

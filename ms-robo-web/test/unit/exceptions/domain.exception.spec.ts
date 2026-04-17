import {
  DomainException,
  EntityNotFoundException,
  BusinessRuleViolationException,
  InvalidDomainDataException,
} from '@shared/exceptions/domain.exception';

describe('DomainException', () => {
  class TestDomainException extends DomainException {
    constructor(message: string, code?: string) {
      super(message, code);
    }
  }

  describe('constructor', () => {
    it('should set message correctly', () => {
      const exception = new TestDomainException('Test error message');

      expect(exception.message).toBe('Test error message');
    });

    it('should set name to constructor name', () => {
      const exception = new TestDomainException('Test error');

      expect(exception.name).toBe('TestDomainException');
    });

    it('should set code to provided value', () => {
      const exception = new TestDomainException('Test error', 'CUSTOM_CODE');

      expect(exception.code).toBe('CUSTOM_CODE');
    });

    it('should default code to constructor name when not provided', () => {
      const exception = new TestDomainException('Test error');

      expect(exception.code).toBe('TestDomainException');
    });

    it('should set timestamp to current date', () => {
      const beforeCreate = new Date();
      const exception = new TestDomainException('Test error');
      const afterCreate = new Date();

      expect(exception.timestamp.getTime()).toBeGreaterThanOrEqual(
        beforeCreate.getTime(),
      );
      expect(exception.timestamp.getTime()).toBeLessThanOrEqual(
        afterCreate.getTime(),
      );
    });

    it('should be instance of Error', () => {
      const exception = new TestDomainException('Test error');

      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
    });
  });
});

describe('EntityNotFoundException', () => {
  describe('constructor', () => {
    it('should create message with entity name and identifier', () => {
      const exception = new EntityNotFoundException('User', '123');

      expect(exception.message).toBe(
        "User with identifier '123' was not found",
      );
    });

    it('should create message with just entity name when identifier not provided', () => {
      const exception = new EntityNotFoundException('User');

      expect(exception.message).toBe('User was not found');
    });

    it('should handle numeric identifier', () => {
      const exception = new EntityNotFoundException('Order', 456);

      expect(exception.message).toBe(
        "Order with identifier '456' was not found",
      );
    });

    it('should set code to ENTITY_NOT_FOUND', () => {
      const exception = new EntityNotFoundException('User', '123');

      expect(exception.code).toBe('ENTITY_NOT_FOUND');
    });

    it('should be instance of DomainException', () => {
      const exception = new EntityNotFoundException('User');

      expect(exception).toBeInstanceOf(DomainException);
    });
  });
});

describe('BusinessRuleViolationException', () => {
  describe('constructor', () => {
    it('should set message correctly', () => {
      const exception = new BusinessRuleViolationException(
        'Cannot process order after cutoff time',
      );

      expect(exception.message).toBe('Cannot process order after cutoff time');
    });

    it('should set code to BUSINESS_RULE_VIOLATION', () => {
      const exception = new BusinessRuleViolationException(
        'Business rule violated',
      );

      expect(exception.code).toBe('BUSINESS_RULE_VIOLATION');
    });

    it('should be instance of DomainException', () => {
      const exception = new BusinessRuleViolationException('Test');

      expect(exception).toBeInstanceOf(DomainException);
    });
  });
});

describe('InvalidDomainDataException', () => {
  describe('constructor', () => {
    it('should set message correctly', () => {
      const exception = new InvalidDomainDataException('Invalid data provided');

      expect(exception.message).toBe('Invalid data provided');
    });

    it('should set code to INVALID_DOMAIN_DATA', () => {
      const exception = new InvalidDomainDataException('Invalid data');

      expect(exception.code).toBe('INVALID_DOMAIN_DATA');
    });

    it('should store provided errors', () => {
      const errors = {
        email: 'Invalid email format',
        age: 'Must be positive number',
      };
      const exception = new InvalidDomainDataException(
        'Validation failed',
        errors,
      );

      expect(exception.errors).toEqual(errors);
    });

    it('should default errors to empty object when not provided', () => {
      const exception = new InvalidDomainDataException('Invalid data');

      expect(exception.errors).toEqual({});
    });

    it('should be instance of DomainException', () => {
      const exception = new InvalidDomainDataException('Test');

      expect(exception).toBeInstanceOf(DomainException);
    });
  });
});

import {
  HttpStatus,
  UnprocessableEntityException,
  ValidationError,
} from '@nestjs/common';
import validationOptions from '@shared/utils/validation-options';

describe('validationOptions', () => {
  describe('configuration', () => {
    it('should have transform enabled', () => {
      expect(validationOptions.transform).toBe(true);
    });

    it('should have whitelist enabled', () => {
      expect(validationOptions.whitelist).toBe(true);
    });

    it('should use UNPROCESSABLE_ENTITY status code', () => {
      expect(validationOptions.errorHttpStatusCode).toBe(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });
  });

  describe('exceptionFactory', () => {
    it('should create UnprocessableEntityException', () => {
      const errors: ValidationError[] = [
        {
          property: 'email',
          constraints: { isEmail: 'email must be an email' },
          children: [],
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);

      expect(exception).toBeInstanceOf(UnprocessableEntityException);
    });

    it('should format single constraint error', () => {
      const errors: ValidationError[] = [
        {
          property: 'name',
          constraints: { isNotEmpty: 'name should not be empty' },
          children: [],
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);
      const response = exception.getResponse() as any;

      expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(response.errors.name).toBe('name should not be empty');
    });

    it('should format multiple constraints on same property', () => {
      const errors: ValidationError[] = [
        {
          property: 'password',
          constraints: {
            minLength: 'password must be at least 8 characters',
            matches: 'password must contain a number',
          },
          children: [],
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);
      const response = exception.getResponse() as any;

      expect(response.errors.password).toContain(
        'password must be at least 8 characters',
      );
      expect(response.errors.password).toContain(
        'password must contain a number',
      );
    });

    it('should format multiple property errors', () => {
      const errors: ValidationError[] = [
        {
          property: 'email',
          constraints: { isEmail: 'email must be an email' },
          children: [],
        },
        {
          property: 'name',
          constraints: { isNotEmpty: 'name should not be empty' },
          children: [],
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);
      const response = exception.getResponse() as any;

      expect(response.errors.email).toBeDefined();
      expect(response.errors.name).toBeDefined();
    });

    it('should handle nested validation errors', () => {
      const errors: ValidationError[] = [
        {
          property: 'address',
          constraints: undefined,
          children: [
            {
              property: 'street',
              constraints: { isNotEmpty: 'street should not be empty' },
              children: [],
            },
            {
              property: 'city',
              constraints: { isNotEmpty: 'city should not be empty' },
              children: [],
            },
          ],
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);
      const response = exception.getResponse() as any;

      expect(response.errors.address).toBeDefined();
      expect(response.errors.address.street).toBe('street should not be empty');
      expect(response.errors.address.city).toBe('city should not be empty');
    });

    it('should handle empty constraints', () => {
      const errors: ValidationError[] = [
        {
          property: 'field',
          constraints: {},
          children: [],
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);
      const response = exception.getResponse() as any;

      expect(response.errors.field).toBe('');
    });

    it('should handle undefined children', () => {
      const errors: ValidationError[] = [
        {
          property: 'field',
          constraints: { required: 'field is required' },
          children: undefined,
        },
      ];

      const exception = validationOptions.exceptionFactory!(errors);
      const response = exception.getResponse() as any;

      expect(response.errors.field).toBe('field is required');
    });
  });
});

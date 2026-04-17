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
    it('should create UnprocessableEntityException with formatted errors', () => {
      // Arrange
      const errors: ValidationError[] = [
        {
          property: 'email',
          constraints: {
            isEmail: 'email must be a valid email',
          },
          children: [],
        },
      ];

      // Act
      const exception = validationOptions.exceptionFactory!(errors);

      // Assert
      expect(exception).toBeInstanceOf(UnprocessableEntityException);
      const response = exception.getResponse() as {
        status: number;
        errors: Record<string, string>;
      };
      expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(response.errors).toEqual({
        email: 'email must be a valid email',
      });
    });

    it('should handle multiple validation errors', () => {
      // Arrange
      const errors: ValidationError[] = [
        {
          property: 'email',
          constraints: {
            isEmail: 'email must be a valid email',
          },
          children: [],
        },
        {
          property: 'password',
          constraints: {
            minLength: 'password must be at least 8 characters',
          },
          children: [],
        },
      ];

      // Act
      const exception = validationOptions.exceptionFactory!(errors);

      // Assert
      const response = exception.getResponse() as {
        status: number;
        errors: Record<string, string>;
      };
      expect(response.errors).toEqual({
        email: 'email must be a valid email',
        password: 'password must be at least 8 characters',
      });
    });

    it('should handle multiple constraints on single property', () => {
      // Arrange
      const errors: ValidationError[] = [
        {
          property: 'password',
          constraints: {
            minLength: 'password must be at least 8 characters',
            maxLength: 'password must be at most 50 characters',
          },
          children: [],
        },
      ];

      // Act
      const exception = validationOptions.exceptionFactory!(errors);

      // Assert
      const response = exception.getResponse() as {
        status: number;
        errors: Record<string, string>;
      };
      expect(response.errors.password).toContain(
        'password must be at least 8 characters',
      );
      expect(response.errors.password).toContain(
        'password must be at most 50 characters',
      );
    });

    it('should handle nested validation errors', () => {
      // Arrange
      const errors: ValidationError[] = [
        {
          property: 'address',
          constraints: {},
          children: [
            {
              property: 'city',
              constraints: {
                isNotEmpty: 'city should not be empty',
              },
              children: [],
            },
            {
              property: 'zip',
              constraints: {
                isString: 'zip must be a string',
              },
              children: [],
            },
          ],
        },
      ];

      // Act
      const exception = validationOptions.exceptionFactory!(errors);

      // Assert
      const response = exception.getResponse() as {
        status: number;
        errors: Record<string, any>;
      };
      expect(response.errors.address).toEqual({
        city: 'city should not be empty',
        zip: 'zip must be a string',
      });
    });

    it('should handle errors with no constraints', () => {
      // Arrange
      const errors: ValidationError[] = [
        {
          property: 'field',
          constraints: undefined,
          children: [],
        },
      ];

      // Act
      const exception = validationOptions.exceptionFactory!(errors);

      // Assert
      const response = exception.getResponse() as {
        status: number;
        errors: Record<string, string>;
      };
      expect(response.errors.field).toBe('');
    });

    it('should handle empty errors array', () => {
      // Arrange
      const errors: ValidationError[] = [];

      // Act
      const exception = validationOptions.exceptionFactory!(errors);

      // Assert
      const response = exception.getResponse() as {
        status: number;
        errors: Record<string, string>;
      };
      expect(response.errors).toEqual({});
    });
  });
});

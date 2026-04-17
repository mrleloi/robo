import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { DomainException } from '@shared/exceptions/domain.exception';
import { ApplicationException } from '@shared/exceptions/application.exception';
import {
  UserNotFoundError,
  InvalidCredentialsError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
  InvalidSessionError,
} from '@core/domain/identity/errors/identity.errors';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';

describe('DomainExceptionFilter', () => {
  let filter: DomainExceptionFilter;
  let mockResponse: { status: jest.Mock; json: jest.Mock };
  let mockArgumentsHost: ArgumentsHost;

  beforeEach(() => {
    filter = new DomainExceptionFilter();

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    mockArgumentsHost = {
      switchToHttp: () => ({
        getResponse: () => mockResponse,
        getRequest: () => ({}),
      }),
    } as unknown as ArgumentsHost;
  });

  describe('catch - HTTP status mapping', () => {
    it('should return 401 Unauthorized for InvalidCredentialsError', () => {
      // Arrange
      const exception = new InvalidCredentialsError();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 Unauthorized for InvalidSessionError', () => {
      // Arrange
      const exception = new InvalidSessionError();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    });

    it('should return 404 Not Found for UserNotFoundError', () => {
      // Arrange
      const exception = new UserNotFoundError('USR-001');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    });

    it('should return 404 Not Found for WithdrawRequestNotFoundError', () => {
      // Arrange
      const exception = new WithdrawRequestNotFoundError('REQ-001');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    });

    it('should return 409 Conflict for UsernameAlreadyExistsError', () => {
      // Arrange
      const exception = new UsernameAlreadyExistsError('testuser');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    });

    it('should return 422 Unprocessable Entity for InvalidRoleError', () => {
      // Arrange
      const exception = new InvalidRoleError('ROLE-001');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });

    it('should return 422 Unprocessable Entity for unmapped DomainException', () => {
      // Arrange - Create a custom domain exception
      class CustomDomainError extends DomainException {
        constructor() {
          super('Custom error', 'CUSTOM_ERROR');
        }
      }
      const exception = new CustomDomainError();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });

    it('should return 400 Bad Request for unmapped ApplicationException', () => {
      // Arrange - Create a custom application exception
      class CustomApplicationError extends ApplicationException {
        constructor() {
          super('Custom app error', 'CUSTOM_APP_ERROR');
        }
      }
      const exception = new CustomApplicationError();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    });
  });

  describe('catch - response body', () => {
    it('should include statusCode in response', () => {
      // Arrange
      const exception = new UserNotFoundError('USR-001');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.NOT_FOUND,
        }),
      );
    });

    it('should include error code in response', () => {
      // Arrange
      const exception = new InvalidCredentialsError();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'INVALID_CREDENTIALS',
        }),
      );
    });

    it('should include message in response', () => {
      // Arrange
      const exception = new UserNotFoundError('USR-001');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('USR-001'),
        }),
      );
    });

    it('should include timestamp in response', () => {
      // Arrange
      const exception = new InvalidCredentialsError();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          timestamp: expect.any(String),
        }),
      );
    });

    it('should use exception timestamp when available', () => {
      // Arrange
      const exception = new InvalidCredentialsError();
      const expectedTimestamp = exception.timestamp.toISOString();

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          timestamp: expectedTimestamp,
        }),
      );
    });
  });

  describe('catch - complete error response', () => {
    it('should return properly formatted error response', () => {
      // Arrange
      const exception = new UsernameAlreadyExistsError('johndoe');

      // Act
      filter.catch(exception, mockArgumentsHost);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith({
        statusCode: HttpStatus.CONFLICT,
        error: 'USERNAME_ALREADY_EXISTS',
        message: "Username 'johndoe' already exists",
        timestamp: expect.any(String),
      });
    });
  });
});

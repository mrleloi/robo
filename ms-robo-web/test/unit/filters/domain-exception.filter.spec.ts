import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';
import { DomainException } from '@shared/exceptions/domain.exception';
import { ApplicationException } from '@shared/exceptions/application.exception';
import {
  InvalidCredentialsError,
  UserNotFoundError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
  InvalidSessionError,
} from '@core/domain/identity/errors/identity.errors';
import {
  QuestionNotFoundError,
  UnauthorizedSubmissionAccessError,
} from '@core/domain/questionnaire/errors';
import {
  WithdrawRequestNotFoundError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import {
  PortfolioRequestNotFoundError,
  UnauthorizedConfirmationError,
  UnauthorizedCancellationError as PortfolioUnauthorizedCancellationError,
} from '@core/domain/portfolio-request/errors/portfolio-request.errors';
import { PortfolioAccessDeniedError } from '@core/domain/portfolio/errors';
import { AccountAccessDeniedError } from '@core/domain/account/errors';
import {
  InstrumentInUseError,
  InstrumentNotFoundError,
} from '@core/domain/instrument/errors';
import {
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';

describe('DomainExceptionFilter', () => {
  let filter: DomainExceptionFilter;
  let mockResponse: {
    status: jest.Mock;
    json: jest.Mock;
  };
  let mockHost: ArgumentsHost;

  beforeEach(() => {
    filter = new DomainExceptionFilter();
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockHost = {
      switchToHttp: jest.fn().mockReturnValue({
        getResponse: jest.fn().mockReturnValue(mockResponse),
      }),
    } as unknown as ArgumentsHost;
  });

  describe('HTTP Status Mapping', () => {
    describe('401 Unauthorized', () => {
      it('should map InvalidCredentialsError to 401', () => {
        const exception = new InvalidCredentialsError();

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(
          HttpStatus.UNAUTHORIZED,
        );
      });

      it('should map InvalidSessionError to 401', () => {
        const exception = new InvalidSessionError();

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(
          HttpStatus.UNAUTHORIZED,
        );
      });
    });

    describe('403 Forbidden', () => {
      it('should map UnauthorizedSubmissionAccessError to 403', () => {
        const exception = new UnauthorizedSubmissionAccessError();

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      });

      it('should map UnauthorizedCancellationError to 403', () => {
        const exception = new UnauthorizedCancellationError();

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      });

      it('should map UnauthorizedConfirmationError to 403', () => {
        const exception = new UnauthorizedConfirmationError();

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      });

      it('should map PortfolioUnauthorizedCancellationError to 403', () => {
        const exception = new PortfolioUnauthorizedCancellationError();

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      });

      it('should map PortfolioAccessDeniedError to 403', () => {
        const exception = new PortfolioAccessDeniedError('portfolio-1');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      });

      it('should map AccountAccessDeniedError to 403', () => {
        const exception = new AccountAccessDeniedError('ACC-001');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      });
    });

    describe('404 Not Found', () => {
      it('should map UserNotFoundError to 404', () => {
        const exception = new UserNotFoundError('user-1');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      });

      it('should map QuestionNotFoundError to 404', () => {
        const exception = new QuestionNotFoundError('q-1');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      });

      it('should map WithdrawRequestNotFoundError to 404', () => {
        const exception = new WithdrawRequestNotFoundError('wr-1');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      });

      it('should map PortfolioRequestNotFoundError to 404', () => {
        const exception = new PortfolioRequestNotFoundError('pr-1');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      });

      it('should map InstrumentNotFoundError to 404', () => {
        const exception = new InstrumentNotFoundError('INS-001');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      });
    });

    describe('400 Bad Request', () => {
      it('should map InvalidWeightageError to 400', () => {
        const exception = new InvalidWeightageError(95);

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(
          HttpStatus.BAD_REQUEST,
        );
      });

      it('should map DuplicateLineIdError to 400', () => {
        const exception = new DuplicateLineIdError(1);

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(
          HttpStatus.BAD_REQUEST,
        );
      });
    });

    describe('409 Conflict', () => {
      it('should map UsernameAlreadyExistsError to 409', () => {
        const exception = new UsernameAlreadyExistsError('testuser');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
      });

      it('should map InstrumentInUseError to 409', () => {
        const exception = new InstrumentInUseError(
          'delete',
          'Used in active portfolios',
        );

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
      });
    });

    describe('422 Unprocessable Entity', () => {
      it('should map InvalidRoleError to 422', () => {
        const exception = new InvalidRoleError('invalid-role');

        filter.catch(exception, mockHost);

        expect(mockResponse.status).toHaveBeenCalledWith(
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      });
    });
  });

  describe('Default Status Codes', () => {
    class UnmappedDomainError extends DomainException {
      constructor() {
        super('Unmapped domain error');
      }
    }

    class UnmappedApplicationError extends ApplicationException {
      constructor() {
        super('Unmapped application error');
      }
    }

    it('should return 422 for unmapped DomainException', () => {
      const exception = new UnmappedDomainError();

      filter.catch(exception, mockHost);

      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });

    it('should return 400 for unmapped ApplicationException', () => {
      const exception = new UnmappedApplicationError();

      filter.catch(exception, mockHost);

      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    });
  });

  describe('Error Response Format', () => {
    it('should build correct error response structure', () => {
      const exception = new UserNotFoundError('user-123');

      filter.catch(exception, mockHost);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.NOT_FOUND,
          error: expect.any(String),
          message: expect.stringContaining('user-123'),
          timestamp: expect.any(String),
        }),
      );
    });

    it('should use exception code if available', () => {
      const exception = new InvalidCredentialsError();

      filter.catch(exception, mockHost);

      const response = mockResponse.json.mock.calls[0][0];
      expect(response.error).toBe(exception.code || exception.name);
    });

    it('should use exception name if code is not available', () => {
      class NoCodeError extends DomainException {
        constructor() {
          super('Error without explicit code');
        }
      }

      const exception = new NoCodeError();

      filter.catch(exception, mockHost);

      const response = mockResponse.json.mock.calls[0][0];
      expect(response.error).toBe('NoCodeError');
    });

    it('should include timestamp in ISO format', () => {
      const exception = new UserNotFoundError('user-1');

      filter.catch(exception, mockHost);

      const response = mockResponse.json.mock.calls[0][0];
      expect(() => new Date(response.timestamp)).not.toThrow();
    });

    it('should use current date if exception timestamp is missing', () => {
      class NoTimestampError extends DomainException {
        constructor() {
          super('No timestamp');
          (this as any).timestamp = undefined;
        }
      }

      const exception = new NoTimestampError();
      const beforeCall = new Date();

      filter.catch(exception, mockHost);

      const response = mockResponse.json.mock.calls[0][0];
      const responseTimestamp = new Date(response.timestamp);
      expect(responseTimestamp.getTime()).toBeGreaterThanOrEqual(
        beforeCall.getTime(),
      );
    });
  });
});

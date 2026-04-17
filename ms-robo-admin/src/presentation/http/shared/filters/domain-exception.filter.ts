import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { DomainException } from '@shared/exceptions/domain.exception';
import { ApplicationException } from '@shared/exceptions/application.exception';
import {
  UserNotFoundError,
  InvalidCredentialsError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
  SessionNotFoundError,
  InvalidSessionError,
} from '@core/domain/identity/errors/identity.errors';
import {
  QuestionNotFoundError,
  SubmissionNotFoundError,
  UnauthorizedSubmissionAccessError,
} from '@core/domain/questionnaire/errors';
import {
  WithdrawRequestNotFoundError,
  OriginalRequestNotFoundError,
  HoldingNotFoundError,
  AccountNotFoundError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import {
  PortfolioRequestNotFoundError,
  PortfolioNotFoundError,
  PortfolioRequestSubmissionNotFoundError,
  PortfolioRequestAccountNotFoundError,
  PortfolioRequestUserNotFoundError,
  UnauthorizedConfirmationError,
  UnauthorizedCancellationError as PortfolioUnauthorizedCancellationError,
} from '@core/domain/portfolio-request/errors/portfolio-request.errors';
import {
  PortfolioAccessDeniedError,
  PortfolioNotFoundError as ClientPortfolioNotFoundError,
  ExportLimitExceededError,
} from '@core/domain/portfolio/errors';
import {
  AccountNotFoundError as AccountDomainNotFoundError,
  AccountAccessDeniedError,
} from '@core/domain/account/errors';
import {
  InstrumentInUseError,
  InstrumentNotFoundError,
} from '@core/domain/instrument/errors';
import {
  TemplateNotFoundError,
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';
import {
  RoleNotFoundError,
  RoleNameAlreadyExistsError,
  CannotModifySystemRoleError,
  CannotDeleteSystemRoleError,
  PermissionAlreadyExistsError,
  PermissionNotFoundError,
} from '@core/domain/authorization/errors';

/**
 * Maps domain exceptions to HTTP status codes.
 */
const domainExceptionStatusMap = new Map<string, HttpStatus>([
  // 401 Unauthorized
  [InvalidCredentialsError.name, HttpStatus.UNAUTHORIZED],
  [InvalidSessionError.name, HttpStatus.UNAUTHORIZED],

  // 403 Forbidden
  [UnauthorizedSubmissionAccessError.name, HttpStatus.FORBIDDEN],
  [UnauthorizedCancellationError.name, HttpStatus.FORBIDDEN],
  [UnauthorizedConfirmationError.name, HttpStatus.FORBIDDEN],
  [PortfolioUnauthorizedCancellationError.name, HttpStatus.FORBIDDEN],
  [PortfolioAccessDeniedError.name, HttpStatus.FORBIDDEN],
  [AccountAccessDeniedError.name, HttpStatus.FORBIDDEN],

  // 404 Not Found
  [UserNotFoundError.name, HttpStatus.NOT_FOUND],
  [SessionNotFoundError.name, HttpStatus.NOT_FOUND],
  [QuestionNotFoundError.name, HttpStatus.NOT_FOUND],
  [SubmissionNotFoundError.name, HttpStatus.NOT_FOUND],
  [WithdrawRequestNotFoundError.name, HttpStatus.NOT_FOUND],
  [OriginalRequestNotFoundError.name, HttpStatus.NOT_FOUND],
  [HoldingNotFoundError.name, HttpStatus.NOT_FOUND],
  [AccountNotFoundError.name, HttpStatus.NOT_FOUND],
  [PortfolioRequestNotFoundError.name, HttpStatus.NOT_FOUND],
  [PortfolioNotFoundError.name, HttpStatus.NOT_FOUND],
  [PortfolioRequestSubmissionNotFoundError.name, HttpStatus.NOT_FOUND],
  [PortfolioRequestAccountNotFoundError.name, HttpStatus.NOT_FOUND],
  [PortfolioRequestUserNotFoundError.name, HttpStatus.NOT_FOUND],
  [ClientPortfolioNotFoundError.name, HttpStatus.NOT_FOUND],
  [AccountDomainNotFoundError.name, HttpStatus.NOT_FOUND],
  [InstrumentNotFoundError.name, HttpStatus.NOT_FOUND],
  [TemplateNotFoundError.name, HttpStatus.NOT_FOUND],
  [RoleNotFoundError.name, HttpStatus.NOT_FOUND],
  [PermissionNotFoundError.name, HttpStatus.NOT_FOUND],

  // 400 Bad Request
  [InvalidWeightageError.name, HttpStatus.BAD_REQUEST],
  [DuplicateLineIdError.name, HttpStatus.BAD_REQUEST],

  // 409 Conflict
  [UsernameAlreadyExistsError.name, HttpStatus.CONFLICT],
  [InstrumentInUseError.name, HttpStatus.CONFLICT],
  [RoleNameAlreadyExistsError.name, HttpStatus.CONFLICT],
  [PermissionAlreadyExistsError.name, HttpStatus.CONFLICT],

  // 400 Bad Request
  [ExportLimitExceededError.name, HttpStatus.BAD_REQUEST],
  [CannotModifySystemRoleError.name, HttpStatus.BAD_REQUEST],
  [CannotDeleteSystemRoleError.name, HttpStatus.BAD_REQUEST],

  // 422 Unprocessable Entity
  [InvalidRoleError.name, HttpStatus.UNPROCESSABLE_ENTITY],
]);

/**
 * Exception filter that catches DomainException and ApplicationException
 * and converts them to appropriate HTTP responses.
 */
@Catch(DomainException, ApplicationException)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(
    exception: DomainException | ApplicationException,
    host: ArgumentsHost,
  ) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status = this.getHttpStatus(exception);
    const errorResponse = this.buildErrorResponse(exception, status);

    response.status(status).json(errorResponse);
  }

  private getHttpStatus(
    exception: DomainException | ApplicationException,
  ): HttpStatus {
    // Check mapped status codes
    const mappedStatus = domainExceptionStatusMap.get(
      exception.constructor.name,
    );
    if (mappedStatus) {
      return mappedStatus;
    }

    // Default based on exception type
    if (exception instanceof ApplicationException) {
      return HttpStatus.BAD_REQUEST;
    }

    // Default for DomainException
    return HttpStatus.UNPROCESSABLE_ENTITY;
  }

  private buildErrorResponse(
    exception: DomainException | ApplicationException,
    status: HttpStatus,
  ) {
    return {
      statusCode: status,
      error: exception.code ?? exception.name,
      message: exception.message,
      timestamp: exception.timestamp?.toISOString() ?? new Date().toISOString(),
    };
  }
}

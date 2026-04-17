import { DomainException } from '@shared/exceptions';

export class PortfolioRequestNotFoundError extends DomainException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Portfolio request with identifier '${identifier}' not found`
        : 'Portfolio request not found',
      'PORTFOLIO_REQUEST_NOT_FOUND',
    );
  }
}

export class PortfolioNotFoundError extends DomainException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Portfolio with identifier '${identifier}' not found`
        : 'Portfolio not found',
      'PORTFOLIO_NOT_FOUND',
    );
  }
}

export class PortfolioRequestSubmissionNotFoundError extends DomainException {
  constructor(submissionId: string) {
    super(
      `Questionnaire submission with id '${submissionId}' not found`,
      'SUBMISSION_NOT_FOUND',
    );
  }
}

export class PortfolioRequestAccountNotFoundError extends DomainException {
  constructor(accountId: string) {
    super(`Account with id '${accountId}' not found`, 'ACCOUNT_NOT_FOUND');
  }
}

export class PortfolioRequestUserNotFoundError extends DomainException {
  constructor(userId: number) {
    super(`User with id '${userId}' not found`, 'USER_NOT_FOUND');
  }
}

export { InvalidStatusTransitionError as PortfolioRequestInvalidStatusTransitionError } from '@core/domain/shared/errors/account-request.errors';

export class DuplicatePendingRequestError extends DomainException {
  constructor(accountId: string, requestType: string) {
    super(
      `Account '${accountId}' already has a pending ${requestType} request`,
      'DUPLICATE_PENDING_REQUEST',
    );
  }
}

export class UnauthorizedConfirmationError extends DomainException {
  constructor() {
    super(
      'You are not authorized to confirm this request',
      'UNAUTHORIZED_CONFIRMATION',
    );
  }
}

export class UnauthorizedApprovalError extends DomainException {
  constructor() {
    super(
      'You are not authorized to approve this request',
      'UNAUTHORIZED_APPROVAL',
    );
  }
}

export class RequestAlreadyConfirmedError extends DomainException {
  constructor(requestId: string) {
    super(
      `Request '${requestId}' has already been confirmed`,
      'REQUEST_ALREADY_CONFIRMED',
    );
  }
}

export {
  RequestAlreadyProcessedError,
  RequestExpiredError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/shared/errors/account-request.errors';

export class InvalidRiskProfileError extends DomainException {
  constructor(message?: string) {
    super(message ?? 'Invalid risk profile data', 'INVALID_RISK_PROFILE');
  }
}

export class PortfolioMismatchError extends DomainException {
  constructor(suggestedRisk: string, portfolioRisk: string) {
    super(
      `Suggested risk level '${suggestedRisk}' does not match portfolio risk level '${portfolioRisk}'`,
      'PORTFOLIO_MISMATCH',
    );
  }
}

export class PortfolioNotPrimaryError extends DomainException {
  constructor(portfolioId: string) {
    super(
      `Portfolio '${portfolioId}' is not the primary portfolio. Only the primary portfolio can be changed.`,
      'PORTFOLIO_NOT_PRIMARY',
    );
  }
}

export class NoPortfolioChangeRequiredError extends DomainException {
  constructor() {
    super(
      'Current portfolio matches suggested portfolio, no change required',
      'NO_PORTFOLIO_CHANGE_REQUIRED',
    );
  }
}

export class MissingSubmissionError extends DomainException {
  constructor() {
    super(
      'A questionnaire submission is required for portfolio assignment',
      'MISSING_SUBMISSION',
    );
  }
}

export class ConfirmationRequiredError extends DomainException {
  constructor(requestId: string) {
    super(
      `Request '${requestId}' requires user confirmation before processing`,
      'CONFIRMATION_REQUIRED',
    );
  }
}

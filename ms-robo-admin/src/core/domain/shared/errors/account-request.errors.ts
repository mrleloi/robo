import { DomainException } from '@shared/exceptions';

export class RequestNotCancellableError extends DomainException {
  constructor(status: string) {
    super(
      `Request with status '${status}' cannot be cancelled`,
      'REQUEST_NOT_CANCELLABLE',
    );
  }
}

export class UnauthorizedCancellationError extends DomainException {
  constructor() {
    super(
      'You are not authorized to cancel this request',
      'UNAUTHORIZED_CANCELLATION',
    );
  }
}

export class RequestExpiredError extends DomainException {
  constructor(requestId: string) {
    super(`Request '${requestId}' has expired`, 'REQUEST_EXPIRED');
  }
}

export class RequestAlreadyProcessedError extends DomainException {
  constructor(requestId: string) {
    super(
      `Request '${requestId}' has already been processed`,
      'REQUEST_ALREADY_PROCESSED',
    );
  }
}

export class AccountNotFoundError extends DomainException {
  constructor(accountId: string) {
    super(`Account with id '${accountId}' not found`, 'ACCOUNT_NOT_FOUND');
  }
}

export class InvalidStatusTransitionError extends DomainException {
  constructor(currentStatus: string, targetStatus: string) {
    super(
      `Cannot transition from '${currentStatus}' to '${targetStatus}'`,
      'INVALID_STATUS_TRANSITION',
    );
  }
}

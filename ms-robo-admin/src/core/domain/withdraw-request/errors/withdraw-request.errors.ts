import { DomainException } from '@shared/exceptions';

export class WithdrawRequestNotFoundError extends DomainException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Withdraw request with identifier '${identifier}' not found`
        : 'Withdraw request not found',
      'WITHDRAW_REQUEST_NOT_FOUND',
    );
  }
}

export class InsufficientBalanceError extends DomainException {
  constructor(available?: string, required?: string) {
    const message =
      available && required
        ? `Insufficient balance: available ${available}, required ${required}`
        : 'Insufficient balance for withdrawal';
    super(message, 'INSUFFICIENT_BALANCE');
  }
}

export class InsufficientHoldingsError extends DomainException {
  constructor(available?: number, required?: number) {
    const message =
      available !== undefined && required !== undefined
        ? `Insufficient holdings: available ${available}, required ${required}`
        : 'Insufficient holdings for redemption';
    super(message, 'INSUFFICIENT_HOLDINGS');
  }
}

export { InvalidStatusTransitionError } from '@core/domain/shared/errors/account-request.errors';

export class WithdrawLimitExceededError extends DomainException {
  constructor(limitType: 'daily' | 'monthly' | 'single', limit?: string) {
    const message = limit
      ? `${limitType.charAt(0).toUpperCase() + limitType.slice(1)} withdrawal limit of ${limit} exceeded`
      : `${limitType.charAt(0).toUpperCase() + limitType.slice(1)} withdrawal limit exceeded`;
    super(message, 'WITHDRAW_LIMIT_EXCEEDED');
  }
}

export class OriginalRequestNotFoundError extends DomainException {
  constructor(requestId: string) {
    super(
      `Original request with id '${requestId}' not found`,
      'ORIGINAL_REQUEST_NOT_FOUND',
    );
  }
}

export {
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/shared/errors/account-request.errors';

export class HoldingNotFoundError extends DomainException {
  constructor(holdingId: string) {
    super(`Holding with id '${holdingId}' not found`, 'HOLDING_NOT_FOUND');
  }
}

export { AccountNotFoundError } from '@core/domain/shared/errors/account-request.errors';

export class DuplicatePendingRequestError extends DomainException {
  constructor(accountId: string) {
    super(
      `Account '${accountId}' already has a pending withdrawal request`,
      'DUPLICATE_PENDING_REQUEST',
    );
  }
}

export { RequestExpiredError } from '@core/domain/shared/errors/account-request.errors';

export class InvalidAmountError extends DomainException {
  constructor(message?: string) {
    super(message ?? 'Amount must be a positive number', 'INVALID_AMOUNT');
  }
}

export class InvalidBankDetailsError extends DomainException {
  constructor(message?: string) {
    super(message ?? 'Invalid bank details provided', 'INVALID_BANK_DETAILS');
  }
}

export { RequestAlreadyProcessedError } from '@core/domain/shared/errors/account-request.errors';

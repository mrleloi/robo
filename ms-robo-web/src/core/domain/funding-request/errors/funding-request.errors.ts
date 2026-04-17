import { DomainException } from '@shared/exceptions';

export class FundingRequestNotFoundError extends DomainException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Funding request with identifier '${identifier}' not found`
        : 'Funding request not found',
      'FUNDING_REQUEST_NOT_FOUND',
    );
  }
}

export class InvalidFundingAmountError extends DomainException {
  constructor(message?: string) {
    super(
      message ?? 'Amount must be a positive number',
      'INVALID_FUNDING_AMOUNT',
    );
  }
}

export class InvalidAttachmentTypeError extends DomainException {
  constructor(allowedTypes?: string[]) {
    const message = allowedTypes
      ? `Invalid attachment type. Allowed types: ${allowedTypes.join(', ')}`
      : 'Invalid attachment type';
    super(message, 'INVALID_ATTACHMENT_TYPE');
  }
}

export class AttachmentRequiredError extends DomainException {
  constructor() {
    super('Proof of transfer attachment is required', 'ATTACHMENT_REQUIRED');
  }
}

export class AttachmentTooLargeError extends DomainException {
  constructor(maxSize?: number) {
    const message = maxSize
      ? `Attachment exceeds maximum size of ${Math.round(maxSize / (1024 * 1024))}MB`
      : 'Attachment exceeds maximum allowed size';
    super(message, 'ATTACHMENT_TOO_LARGE');
  }
}

export class InvalidFundingStatusTransitionError extends DomainException {
  constructor(currentStatus: string, targetStatus: string) {
    super(
      `Cannot transition funding request from '${currentStatus}' to '${targetStatus}'`,
      'INVALID_FUNDING_STATUS_TRANSITION',
    );
  }
}

export class DuplicatePendingFundingRequestError extends DomainException {
  constructor(accountId: string) {
    super(
      `Account '${accountId}' already has a pending funding request`,
      'DUPLICATE_PENDING_FUNDING_REQUEST',
    );
  }
}

export class FundingRequestNotApprovableError extends DomainException {
  constructor(status: string) {
    super(
      `Funding request with status '${status}' cannot be approved`,
      'FUNDING_REQUEST_NOT_APPROVABLE',
    );
  }
}

export class FundingRequestNotRejectableError extends DomainException {
  constructor(status: string) {
    super(
      `Funding request with status '${status}' cannot be rejected`,
      'FUNDING_REQUEST_NOT_REJECTABLE',
    );
  }
}

export class AccountNotFoundForFundingError extends DomainException {
  constructor(accountId: string) {
    super(`Account with id '${accountId}' not found`, 'ACCOUNT_NOT_FOUND');
  }
}

export class UnauthorizedFundingAccessError extends DomainException {
  constructor() {
    super(
      'You are not authorized to access this funding request',
      'UNAUTHORIZED_FUNDING_ACCESS',
    );
  }
}

import { DomainException } from '@shared/exceptions';

export class AccountNotFoundError extends DomainException {
  constructor(accountId: string) {
    super(`Account '${accountId}' not found`, 'ACCOUNT_NOT_FOUND');
  }
}

export class AccountAccessDeniedError extends DomainException {
  constructor(accountId: string) {
    super(`Access denied to account '${accountId}'`, 'ACCOUNT_ACCESS_DENIED');
  }
}

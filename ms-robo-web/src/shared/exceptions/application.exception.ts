import { BaseException } from './base.exception';

/**
 * Base class for all application layer exceptions.
 * Application exceptions represent use case/application logic failures.
 */
export abstract class ApplicationException extends BaseException {}

/**
 * Exception thrown when user authentication fails.
 */
export class AuthenticationException extends ApplicationException {
  constructor(message?: string) {
    super(message ?? 'Authentication failed', 'AUTHENTICATION_FAILED');
  }
}

/**
 * Exception thrown when user is not authorized to perform an action.
 */
export class AuthorizationException extends ApplicationException {
  constructor(message?: string) {
    super(message ?? 'Not authorized to perform this action', 'NOT_AUTHORIZED');
  }
}

/**
 * Exception thrown when a resource already exists.
 */
export class ConflictException extends ApplicationException {
  constructor(resource: string, identifier?: string) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' already exists`
      : `${resource} already exists`;
    super(message, 'RESOURCE_CONFLICT');
  }
}

/**
 * Exception thrown when use case input validation fails.
 */
export class ValidationException extends ApplicationException {
  public readonly errors: Record<string, string[]>;

  constructor(errors: Record<string, string[]>) {
    super('Validation failed', 'VALIDATION_FAILED');
    this.errors = errors;
  }
}

import { BaseException } from './base.exception';

/**
 * Base class for all domain exceptions.
 * Domain exceptions represent business rule violations.
 */
export abstract class DomainException extends BaseException {}

/**
 * Exception thrown when an entity is not found.
 */
export class EntityNotFoundException extends DomainException {
  constructor(entityName: string, identifier?: string | number) {
    const message = identifier
      ? `${entityName} with identifier '${identifier}' was not found`
      : `${entityName} was not found`;
    super(message, 'ENTITY_NOT_FOUND');
  }
}

/**
 * Exception thrown when a business rule is violated.
 */
export class BusinessRuleViolationException extends DomainException {
  constructor(message: string) {
    super(message, 'BUSINESS_RULE_VIOLATION');
  }
}

/**
 * Exception thrown when input validation fails at domain level.
 */
export class InvalidDomainDataException extends DomainException {
  public readonly errors: Record<string, string>;

  constructor(message: string, errors?: Record<string, string>) {
    super(message, 'INVALID_DOMAIN_DATA');
    this.errors = errors ?? {};
  }
}

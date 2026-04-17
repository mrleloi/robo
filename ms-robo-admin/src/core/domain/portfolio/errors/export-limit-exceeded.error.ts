import { DomainException } from '@shared/exceptions';

export class ExportLimitExceededError extends DomainException {
  constructor(actualCount: number, maxAllowed: number) {
    super(
      `Export limit exceeded: ${actualCount} rows exceeds maximum of ${maxAllowed}. Please narrow your filters.`,
      'EXPORT_LIMIT_EXCEEDED',
    );
  }
}

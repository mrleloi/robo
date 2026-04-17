import { DomainException } from '@shared/exceptions';

export class DuplicateLineIdError extends DomainException {
  constructor(lineId: number) {
    super(
      `Duplicate line ID '${lineId}' in template details`,
      'DUPLICATE_LINE_ID',
    );
  }
}

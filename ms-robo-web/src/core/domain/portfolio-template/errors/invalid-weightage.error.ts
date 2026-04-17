import { DomainException } from '@shared/exceptions';

export class InvalidWeightageError extends DomainException {
  constructor(totalWeightage: number) {
    super(
      `Total weightage must equal 100%, got ${totalWeightage}%`,
      'INVALID_WEIGHTAGE',
    );
  }
}

import {
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';

export interface TemplateDetailValidationInput {
  lineId: number;
  weightage: number;
}

/**
 * Validates template detail entries:
 * - Total weightage must sum to 100% (within 0.01 tolerance)
 * - All lineIds must be unique
 */
export function validateTemplateDetails(
  details: TemplateDetailValidationInput[],
): void {
  // Validate weightage sum = 100%
  const totalWeightage = details.reduce((sum, d) => sum + d.weightage, 0);
  if (Math.abs(totalWeightage - 100) > 0.01) {
    throw new InvalidWeightageError(totalWeightage);
  }

  // Validate unique lineIds
  const lineIds = details.map((d) => d.lineId);
  const uniqueLineIds = new Set(lineIds);
  if (uniqueLineIds.size !== lineIds.length) {
    const duplicateLineId = lineIds.find(
      (id, index) => lineIds.indexOf(id) !== index,
    );
    throw new DuplicateLineIdError(duplicateLineId!);
  }
}

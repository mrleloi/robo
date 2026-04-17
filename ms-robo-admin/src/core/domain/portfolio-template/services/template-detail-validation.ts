import { InvalidWeightageError, DuplicateLineIdError } from '../errors';

interface TemplateDetail {
  lineId: number;
  weightage: number;
}

/**
 * Validates template detail entries for weightage sum and unique lineIds.
 * Shared by CreateTemplateHandler and UpdateTemplateHandler.
 */
export function validateTemplateDetails(details: TemplateDetail[]): void {
  const totalWeightage = details.reduce((sum, d) => sum + d.weightage, 0);
  if (Math.abs(totalWeightage - 100) > 0.01) {
    throw new InvalidWeightageError(totalWeightage);
  }

  const lineIds = details.map((d) => d.lineId);
  const uniqueLineIds = new Set(lineIds);
  if (uniqueLineIds.size !== lineIds.length) {
    const duplicateLineId = lineIds.find(
      (id, index) => lineIds.indexOf(id) !== index,
    );
    throw new DuplicateLineIdError(duplicateLineId!);
  }
}

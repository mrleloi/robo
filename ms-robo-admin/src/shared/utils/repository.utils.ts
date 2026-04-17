import { IsNull, type ObjectLiteral, type Repository } from 'typeorm';

/**
 * Apply audit tracking fields (updatedBy, updatedIp) from the data object
 * to a partial update fields object.
 */
export function applyAuditFields<T extends ObjectLiteral>(
  updateFields: Partial<T>,
  data: { updatedBy?: string; updatedIp?: string },
): void {
  if (data.updatedBy !== undefined) {
    (updateFields as Record<string, unknown>).updatedBy = data.updatedBy;
  }
  if (data.updatedIp !== undefined) {
    (updateFields as Record<string, unknown>).updatedIp = data.updatedIp;
  }
}

/**
 * Persist partial updates to an entity, reload it from the database,
 * and throw if the entity is no longer found (e.g. concurrent delete).
 *
 * Shared by PortfolioRelationalRepository and GoalRelationalRepository.
 */
export async function updateAndReload<T extends ObjectLiteral>(
  repository: Repository<T>,
  id: string,
  updateFields: Partial<T>,
  entityName: string,
): Promise<T> {
  await repository.update(id, updateFields as any);

  const updated = await repository.findOne({
    where: { id, deletedAt: IsNull() } as any,
  });

  if (!updated) {
    throw new Error(`${entityName} ${id} not found after update`);
  }

  return updated;
}

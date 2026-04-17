import { IsNull, Repository, ObjectLiteral } from 'typeorm';

/**
 * Builds a partial update payload by picking only defined (non-undefined) fields from the data object.
 */
export function buildDefinedFields<T extends ObjectLiteral>(
  data: object,
): Partial<T> {
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      fields[key] = value;
    }
  }
  return fields as Partial<T>;
}

/**
 * Updates an entity and reloads it from the database, throwing if not found after update.
 * Suitable for soft-deletable entities (checks deletedAt IS NULL).
 */
export async function updateAndReload<T extends ObjectLiteral>(
  repository: Repository<T>,
  id: string,
  updateData: object,
  entityName: string,
): Promise<T> {
  const fields = buildDefinedFields<T>(updateData);
  await repository.update(id, fields);

  const updated = await repository.findOne({
    where: { id, deletedAt: IsNull() } as any,
  });

  if (!updated) {
    throw new Error(`${entityName} ${id} not found after update`);
  }

  return updated;
}

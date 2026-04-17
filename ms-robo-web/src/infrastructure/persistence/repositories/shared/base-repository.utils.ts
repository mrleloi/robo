import { Repository, ObjectLiteral } from 'typeorm';

/**
 * Standard create: repository.create(data) then repository.save(entity)
 */
export async function createEntity<T extends ObjectLiteral>(
  repository: Repository<T>,
  data: Partial<T>,
): Promise<T> {
  const entity = repository.create(data as T);
  return repository.save(entity);
}

/**
 * Batch create: repository.create(data[]) then repository.save(entities)
 */
export async function createEntities<T extends ObjectLiteral>(
  repository: Repository<T>,
  data: Partial<T>[],
): Promise<T[]> {
  const entities = repository.create(data as T[]);
  return repository.save(entities);
}

/**
 * Standard update-then-reload pattern.
 * Uses the provided findById callback so relations are preserved.
 */
export async function updateAndReloadEntity<T extends ObjectLiteral>(
  repository: Repository<T>,
  id: string,
  data: Partial<T>,
  findById: (id: string) => Promise<T | null>,
  entityName: string,
): Promise<T> {
  await repository.update(id, data);
  const updated = await findById(id);
  if (!updated) {
    throw new Error(`${entityName} ${id} not found after update`);
  }
  return updated;
}

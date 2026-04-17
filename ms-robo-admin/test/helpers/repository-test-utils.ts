import { ObjectLiteral, Repository, SelectQueryBuilder } from 'typeorm';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';

/**
 * Creates a mock SelectQueryBuilder with chainable methods commonly used in repository tests.
 * All chainable methods return `this` to allow method chaining.
 *
 * @template T - The entity type for the query builder
 * @returns A jest-mocked SelectQueryBuilder
 */
export function createMockQueryBuilder<T extends ObjectLiteral>(): jest.Mocked<
  SelectQueryBuilder<T>
> {
  const queryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
    where: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    orWhere: jest.fn().mockReturnThis(),
    having: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    addGroupBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    offset: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getOne: jest.fn(),
    getRawOne: jest.fn(),
    getRawMany: jest.fn(),
    getCount: jest.fn(),
  } as unknown as jest.Mocked<SelectQueryBuilder<T>>;

  return queryBuilder;
}

/**
 * Creates a mock Repository with common methods used in repository adapter tests.
 *
 * @template T - The entity type for the repository
 * @param queryBuilder - Optional pre-configured query builder to return from createQueryBuilder
 * @returns A jest-mocked Repository
 */
export function createMockRepository<T extends ObjectLiteral>(
  queryBuilder?: jest.Mocked<SelectQueryBuilder<T>>,
): jest.Mocked<Repository<T>> {
  const repository = {
    findOne: jest.fn(),
    find: jest.fn(),
    findBy: jest.fn(),
    findOneBy: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    count: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    softDelete: jest.fn(),
    remove: jest.fn(),
    merge: jest.fn(),
    preload: jest.fn(),
    insert: jest.fn(),
    upsert: jest.fn(),
  } as unknown as jest.Mocked<Repository<T>>;

  return repository;
}

/**
 * Creates a mock IdGeneratorPort for generating unique IDs in tests.
 *
 * @returns A jest-mocked IdGeneratorPort
 */
export function createMockIdGenerator(): jest.Mocked<IdGeneratorPort> {
  return {
    generate: jest.fn(),
    generateBatch: jest.fn(),
  } as jest.Mocked<IdGeneratorPort>;
}

/**
 * Options for configuring repository adapter test setup.
 */
export interface RepositoryAdapterTestSetup<T extends ObjectLiteral> {
  /** The mocked query builder */
  queryBuilder: jest.Mocked<SelectQueryBuilder<T>>;
  /** The mocked repository */
  repository: jest.Mocked<Repository<T>>;
  /** The mocked ID generator */
  idGenerator: jest.Mocked<IdGeneratorPort>;
}

/**
 * Creates a complete set of mocks for repository adapter tests.
 * This is a convenience function that creates and wires together
 * the query builder, repository, and ID generator mocks.
 *
 * @template T - The entity type
 * @returns An object containing all necessary mocks for repository adapter tests
 */
export function createRepositoryAdapterTestSetup<
  T extends ObjectLiteral,
>(): RepositoryAdapterTestSetup<T> {
  const queryBuilder = createMockQueryBuilder<T>();
  const repository = createMockRepository<T>(queryBuilder);
  const idGenerator = createMockIdGenerator();

  return {
    queryBuilder,
    repository,
    idGenerator,
  };
}

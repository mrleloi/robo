import { GetManagedClientsHandler } from '@core/application/identity/queries/get-managed-clients/get-managed-clients.handler';
import { GetManagedClientsQuery } from '@core/application/identity/queries/get-managed-clients/get-managed-clients.query';
import { EntityStatus } from '@persistence/entities';

describe('GetManagedClientsHandler', () => {
  let handler: GetManagedClientsHandler;
  let mockQueryBuilder: Record<string, jest.Mock>;
  let mockRepo: { createQueryBuilder: jest.Mock };

  const mockRows = [
    {
      clientId: 'client-1',
      clientName: 'Client A',
      userId: 'user-1',
      username: 'johndoe',
      firstName: 'John',
      lastName: 'Doe',
      status: 'ACTIVE',
    },
    {
      clientId: 'client-2',
      clientName: 'Client B',
      userId: 'user-2',
      username: 'janedoe',
      firstName: 'Jane',
      lastName: 'Doe',
      status: 'ACTIVE',
    },
  ];

  beforeEach(() => {
    mockQueryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue(mockRows),
    };

    mockRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    handler = new GetManagedClientsHandler(mockRepo as any);
  });

  it('should create query builder with alias "tcc"', async () => {
    await handler.execute(new GetManagedClientsQuery('user-id'));

    expect(mockRepo.createQueryBuilder).toHaveBeenCalledWith('tcc');
  });

  it('should join trCode, agent, client, and user tables', async () => {
    await handler.execute(new GetManagedClientsQuery('user-id'));

    expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith('tcc.trCode', 'tc');
    expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith('tc.agent', 'ag');
    expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith('tcc.client', 'c');
    expect(mockQueryBuilder.leftJoin).toHaveBeenCalledWith('c.user', 'u');
  });

  it('should select correct columns', async () => {
    await handler.execute(new GetManagedClientsQuery('user-id'));

    expect(mockQueryBuilder.select).toHaveBeenCalledWith([
      'DISTINCT c.id AS "clientId"',
      'c.name AS "clientName"',
      'c.user_id AS "userId"',
      'u.username AS "username"',
      'u."firstName" AS "firstName"',
      'u."lastName" AS "lastName"',
      'c.status AS "status"',
    ]);
  });

  it('should filter by userId and active status', async () => {
    const userId = 'test-user-id';

    await handler.execute(new GetManagedClientsQuery(userId));

    expect(mockQueryBuilder.where).toHaveBeenCalledWith('ag.userId = :userId', {
      userId,
    });
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'tc.status = :status',
      { status: EntityStatus.ACTIVE },
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'ag.deletedAt IS NULL',
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'c.deletedAt IS NULL',
    );
  });

  it('should order results by client name ascending', async () => {
    await handler.execute(new GetManagedClientsQuery('user-id'));

    expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('c.name', 'ASC');
  });

  it('should return raw rows from query builder', async () => {
    const result = await handler.execute(new GetManagedClientsQuery('user-id'));

    expect(result).toEqual(mockRows);
  });

  it('should return empty array when no clients found', async () => {
    mockQueryBuilder.getRawMany.mockResolvedValue([]);

    const result = await handler.execute(new GetManagedClientsQuery('user-id'));

    expect(result).toEqual([]);
  });
});

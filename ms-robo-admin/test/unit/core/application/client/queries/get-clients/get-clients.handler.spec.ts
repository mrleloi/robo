import { GetClientsHandler } from '@core/application/client/queries/get-clients/get-clients.handler';
import { GetClientsQuery } from '@core/application/client/queries/get-clients/get-clients.query';
import { ClientRepository } from '@persistence/repositories/abstracts';
import { EntityStatus } from '@persistence/entities';
import { createMockClientRepository } from '@test/helpers';

describe('GetClientsHandler', () => {
  let handler: GetClientsHandler;
  let clientRepository: jest.Mocked<ClientRepository>;

  const mockPaginatedResult = {
    data: [
      {
        id: 'CLT-00000001',
        name: 'John Doe',
        shortName: 'JD',
        nric: 'S1234567A',
        status: EntityStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'CLT-00000002',
        name: 'Jane Smith',
        shortName: 'JS',
        nric: 'S7654321B',
        status: EntityStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    total: 2,
    page: 1,
    limit: 20,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  beforeEach(() => {
    clientRepository = createMockClientRepository();
    handler = new GetClientsHandler(clientRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('execute', () => {
    it('should return paginated clients', async () => {
      clientRepository.findWithFilters.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetClientsQuery({});
      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
    });

    it('should pass search filter to repository', async () => {
      clientRepository.findWithFilters.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetClientsQuery({ search: 'John' });
      await handler.execute(query);

      expect(clientRepository.findWithFilters).toHaveBeenCalledWith(
        { search: 'John', status: undefined },
        undefined,
      );
    });

    it('should pass status filter to repository', async () => {
      clientRepository.findWithFilters.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetClientsQuery({ status: 'active' });
      await handler.execute(query);

      expect(clientRepository.findWithFilters).toHaveBeenCalledWith(
        { search: undefined, status: 'active' },
        undefined,
      );
    });

    it('should pass pagination options to repository', async () => {
      clientRepository.findWithFilters.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetClientsQuery(
        {},
        { page: 2, limit: 10, sortBy: 'name', sortOrder: 'ASC' },
      );
      await handler.execute(query);

      expect(clientRepository.findWithFilters).toHaveBeenCalledWith(
        { search: undefined, status: undefined },
        { page: 2, limit: 10, sortBy: 'name', sortOrder: 'ASC' },
      );
    });

    it('should return empty result when no clients match', async () => {
      clientRepository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      });

      const query = new GetClientsQuery({ search: 'nonexistent' });
      const result = await handler.execute(query);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should propagate repository errors', async () => {
      clientRepository.findWithFilters.mockRejectedValue(
        new Error('Database connection failed'),
      );

      const query = new GetClientsQuery({});

      await expect(handler.execute(query)).rejects.toThrow(
        'Database connection failed',
      );
    });
  });
});

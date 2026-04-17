import { QueryBus } from '@nestjs/cqrs';
import { ClientController } from '@presentation/http/client/controllers/client.controller';
import { GetMyAccountsQuery } from '@core/application/client/queries/get-my-accounts/get-my-accounts.query';
import { GetClientsQuery } from '@core/application/client/queries/get-clients/get-clients.query';
import { GetClientByIdQuery } from '@core/application/client/queries/get-client-by-id/get-client-by-id.query';
import type { GetMyAccountsResult } from '@core/application/client/queries/get-my-accounts/get-my-accounts.result';
import { EntityStatus, RiskLevel } from '@persistence/entities';
import { setupControllerTest } from '@test/helpers';
import type { QueryClientsDto } from '@presentation/http/client/dto';

describe('ClientController', () => {
  let controller: ClientController;
  let queryBus: jest.Mocked<QueryBus>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
  };

  const mockRequest = {
    user: mockUser,
  };

  const mockAccountsResult: GetMyAccountsResult = [
    {
      id: 'ACC-00000001',
      name: 'Test Account',
      status: EntityStatus.ACTIVE,
      portfolio: {
        id: 'PTF-00000001',
        name: 'Test Portfolio',
        riskLevel: RiskLevel.MEDIUM,
      },
    },
  ];

  const mockClient = {
    id: 'CLT-00000001',
    name: 'John Doe',
    shortName: 'JD',
    nric: 'S1234567A',
    gender: 'Male',
    dateOfBirth: new Date('1990-01-01'),
    status: EntityStatus.ACTIVE,
    userId: 'USR-00000001',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPaginatedClients = {
    data: [mockClient],
    total: 1,
    page: 1,
    limit: 20,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(ClientController);
    controller = setup.controller;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getClients', () => {
    it('should return paginated clients', async () => {
      queryBus.execute.mockResolvedValue(mockPaginatedClients);

      const query: QueryClientsDto = {};
      const result = await controller.getClients(query as any);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetClientsQuery),
      );
    });

    it('should pass search and status filters', async () => {
      queryBus.execute.mockResolvedValue(mockPaginatedClients);

      const query: QueryClientsDto = {
        search: 'John',
        status: 'active',
      };
      await controller.getClients(query as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetClientsQuery(
          { search: 'John', status: 'active' },
          {
            page: undefined,
            limit: undefined,
            sortBy: undefined,
            sortOrder: undefined,
          },
        ),
      );
    });

    it('should pass pagination options', async () => {
      queryBus.execute.mockResolvedValue(mockPaginatedClients);

      const query: QueryClientsDto = {
        page: 2,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      };
      await controller.getClients(query as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetClientsQuery(
          { search: undefined, status: undefined },
          { page: 2, limit: 10, sortBy: 'name', sortOrder: 'ASC' },
        ),
      );
    });

    it('should return empty result when no clients match', async () => {
      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      });

      const result = await controller.getClients({} as any);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getClientById', () => {
    it('should return client by id', async () => {
      queryBus.execute.mockResolvedValue(mockClient);

      const result = await controller.getClientById('CLT-00000001');

      expect(result.id).toBe('CLT-00000001');
      expect(result.name).toBe('John Doe');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetClientByIdQuery('CLT-00000001'),
      );
    });

    it('should convert dateOfBirth to ISO string', async () => {
      queryBus.execute.mockResolvedValue(mockClient);

      const result = await controller.getClientById('CLT-00000001');

      expect(result.dateOfBirth).toBe('1990-01-01');
    });

    it('should propagate not found errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Client not found'));

      await expect(controller.getClientById('CLT-99999999')).rejects.toThrow(
        'Client not found',
      );
    });
  });

  describe('getMyAccounts', () => {
    it('should return accounts for authenticated user', async () => {
      queryBus.execute.mockResolvedValue(mockAccountsResult);

      const result = await controller.getMyAccounts(mockRequest);

      expect(result.data).toEqual(mockAccountsResult);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetMyAccountsQuery(mockUser.id),
      );
    });

    it('should return empty array when no accounts', async () => {
      queryBus.execute.mockResolvedValue([]);

      const result = await controller.getMyAccounts(mockRequest);

      expect(result.data).toEqual([]);
    });

    it('should return multiple accounts', async () => {
      const multipleAccounts: GetMyAccountsResult = [
        {
          id: 'ACC-00000001',
          name: 'Account 1',
          status: EntityStatus.ACTIVE,
          portfolio: null,
        },
        {
          id: 'ACC-00000002',
          name: 'Account 2',
          status: EntityStatus.ACTIVE,
          portfolio: {
            id: 'PTF-00000002',
            name: 'Portfolio 2',
            riskLevel: RiskLevel.HIGH,
          },
        },
      ];

      queryBus.execute.mockResolvedValue(multipleAccounts);

      const result = await controller.getMyAccounts(mockRequest);

      expect(result.data).toHaveLength(2);
    });

    it('should propagate query errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(controller.getMyAccounts(mockRequest)).rejects.toThrow(
        'Database error',
      );
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { QueryBus } from '@nestjs/cqrs';
import { ClientController } from '@presentation/http/client/controllers/client.controller';
import { GetMyAccountsQuery } from '@core/application/client/queries/get-my-accounts/get-my-accounts.query';
import { TrAccessService } from '@core/application/shared/services';

describe('ClientController', () => {
  let controller: ClientController;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const mockTrAccessService = {
      resolveUserId: jest.fn().mockImplementation((req) => req.user.id),
      validateTrManagesClient: jest.fn(),
      getManagedAccounts: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientController],
      providers: [
        { provide: QueryBus, useValue: queryBus },
        { provide: TrAccessService, useValue: mockTrAccessService },
      ],
    }).compile();

    controller = module.get<ClientController>(ClientController);
  });

  describe('getMyAccounts', () => {
    it('should return accounts for authenticated user', async () => {
      const userId = 'user-123';
      const mockAccounts = [
        {
          id: 'acc-1',
          name: 'My Account',
          portfolios: [{ id: 'ptf-1', name: 'Growth Portfolio' }],
        },
      ];

      queryBus.execute.mockResolvedValue(mockAccounts);

      const request = { user: { id: userId } };
      const result = await controller.getMyAccounts(undefined as any, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetMyAccountsQuery),
      );
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetMyAccountsQuery(userId),
      );
      expect(result).toEqual({ data: mockAccounts });
    });

    it('should pass correct user ID to query', async () => {
      const userId = 'user-456';
      queryBus.execute.mockResolvedValue([]);

      const request = { user: { id: userId } };
      await controller.getMyAccounts(undefined as any, request);

      const query = queryBus.execute.mock.calls[0][0] as GetMyAccountsQuery;
      expect(query.userId).toBe(userId);
    });

    it('should return empty data when no accounts found', async () => {
      queryBus.execute.mockResolvedValue([]);

      const request = { user: { id: 'user-789' } };
      const result = await controller.getMyAccounts(undefined as any, request);

      expect(result).toEqual({ data: [] });
    });

    it('should handle multiple accounts with portfolios', async () => {
      const mockAccounts = [
        {
          id: 'acc-1',
          name: 'Account One',
          portfolio: { id: 'ptf-1', name: 'Portfolio A' },
        },
        {
          id: 'acc-2',
          name: 'Account Two',
          portfolio: { id: 'ptf-2', name: 'Portfolio B' },
        },
      ];

      queryBus.execute.mockResolvedValue(mockAccounts);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getMyAccounts(undefined as any, request);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].portfolio).toBeDefined();
      expect(result.data[1].portfolio).toBeDefined();
    });
  });
});

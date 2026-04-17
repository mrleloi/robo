import { GetMyAccountsHandler } from '@core/application/client/queries/get-my-accounts/get-my-accounts.handler';
import { GetMyAccountsQuery } from '@core/application/client/queries/get-my-accounts/get-my-accounts.query';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { EntityStatus, RiskLevel } from '@persistence/entities';

describe('GetMyAccountsHandler', () => {
  let handler: GetMyAccountsHandler;
  let accountRepository: any;

  beforeEach(() => {
    accountRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByUserIdWithPortfolios: jest.fn(),
    };
    handler = new GetMyAccountsHandler(accountRepository);
  });

  describe('execute', () => {
    it('should return accounts with portfolios for user', async () => {
      const mockAccounts = [
        {
          id: 'acc-1',
          name: 'Investment Account',
          status: EntityStatus.ACTIVE,
          portfolio: {
            id: 'ptf-1',
            name: 'Growth Portfolio',
            riskLevel: RiskLevel.MEDIUM,
          },
        },
        {
          id: 'acc-2',
          name: 'Savings Account',
          status: EntityStatus.ACTIVE,
          portfolio: null,
        },
      ];

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );

      const query = new GetMyAccountsQuery('user-123');
      const result = await handler.execute(query);

      expect(accountRepository.findByUserIdWithPortfolios).toHaveBeenCalledWith(
        'user-123',
      );
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('acc-1');
      expect(result[0].portfolio).toBeDefined();
      expect(result[0].portfolio?.name).toBe('Growth Portfolio');
      expect(result[1].portfolio).toBeNull();
    });

    it('should return empty array when user has no accounts', async () => {
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      const query = new GetMyAccountsQuery('user-without-accounts');
      const result = await handler.execute(query);

      expect(result).toEqual([]);
    });

    it('should return accounts with different statuses', async () => {
      const mockAccounts = [
        {
          id: 'acc-1',
          name: 'Active Account',
          status: EntityStatus.ACTIVE,
          portfolio: null,
        },
        {
          id: 'acc-2',
          name: 'Inactive Account',
          status: EntityStatus.INACTIVE,
          portfolio: null,
        },
      ];

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );

      const query = new GetMyAccountsQuery('user-123');
      const result = await handler.execute(query);

      expect(result[0].status).toBe(EntityStatus.ACTIVE);
      expect(result[1].status).toBe(EntityStatus.INACTIVE);
    });

    it('should return accounts with different risk level portfolios', async () => {
      const mockAccounts = [
        {
          id: 'acc-1',
          name: 'Conservative Account',
          status: EntityStatus.ACTIVE,
          portfolio: {
            id: 'ptf-1',
            name: 'Safe Portfolio',
            riskLevel: RiskLevel.LOW,
          },
        },
        {
          id: 'acc-2',
          name: 'Aggressive Account',
          status: EntityStatus.ACTIVE,
          portfolio: {
            id: 'ptf-2',
            name: 'High Growth Portfolio',
            riskLevel: RiskLevel.HIGH,
          },
        },
      ];

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );

      const query = new GetMyAccountsQuery('user-123');
      const result = await handler.execute(query);

      expect(result[0].portfolio?.riskLevel).toBe(RiskLevel.LOW);
      expect(result[1].portfolio?.riskLevel).toBe(RiskLevel.HIGH);
    });
  });
});

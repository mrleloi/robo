import { GetMyAccountsHandler } from '@core/application/client/queries/get-my-accounts/get-my-accounts.handler';
import { GetMyAccountsQuery } from '@core/application/client/queries/get-my-accounts/get-my-accounts.query';
import { GetMyAccountsResult } from '@core/application/client/queries/get-my-accounts/get-my-accounts.result';
import { AccountRepository } from '@persistence/repositories/abstracts';
import { EntityStatus, RiskLevel } from '@persistence/entities';
import { createMockAccountRepository } from '@test/helpers';

describe('GetMyAccountsHandler', () => {
  let handler: GetMyAccountsHandler;
  let accountRepository: jest.Mocked<AccountRepository>;

  const mockAccountsResult: GetMyAccountsResult = [
    {
      id: 'ACC-00000001',
      name: 'Investment Account',
      status: EntityStatus.ACTIVE,
      portfolio: {
        id: 'PTF-00000001',
        name: 'Growth Portfolio',
        riskLevel: RiskLevel.MEDIUM,
      },
    },
    {
      id: 'ACC-00000002',
      name: 'Savings Account',
      status: EntityStatus.ACTIVE,
      portfolio: null,
    },
  ];

  beforeEach(() => {
    accountRepository = createMockAccountRepository();

    handler = new GetMyAccountsHandler(accountRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('execute', () => {
    it('should return accounts with portfolios for a user', async () => {
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsResult,
      );

      const query = new GetMyAccountsQuery('USR-00000001');
      const result = await handler.execute(query);

      expect(result).toEqual(mockAccountsResult);
      expect(result).toHaveLength(2);
      expect(accountRepository.findByUserIdWithPortfolios).toHaveBeenCalledWith(
        'USR-00000001',
      );
    });

    it('should return empty array when user has no accounts', async () => {
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      const query = new GetMyAccountsQuery('USR-NONEXISTENT');
      const result = await handler.execute(query);

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
      expect(accountRepository.findByUserIdWithPortfolios).toHaveBeenCalledWith(
        'USR-NONEXISTENT',
      );
    });

    it('should include accounts without portfolios', async () => {
      const accountsWithoutPortfolio: GetMyAccountsResult = [
        {
          id: 'ACC-00000003',
          name: 'Empty Account',
          status: EntityStatus.ACTIVE,
          portfolio: null,
        },
      ];

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        accountsWithoutPortfolio,
      );

      const query = new GetMyAccountsQuery('USR-00000002');
      const result = await handler.execute(query);

      expect(result[0].portfolio).toBeNull();
    });

    it('should include accounts with different statuses', async () => {
      const accountsWithStatuses: GetMyAccountsResult = [
        {
          id: 'ACC-00000004',
          name: 'Active Account',
          status: EntityStatus.ACTIVE,
          portfolio: null,
        },
        {
          id: 'ACC-00000005',
          name: 'Inactive Account',
          status: EntityStatus.INACTIVE,
          portfolio: null,
        },
      ];

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        accountsWithStatuses,
      );

      const query = new GetMyAccountsQuery('USR-00000003');
      const result = await handler.execute(query);

      expect(result[0].status).toBe(EntityStatus.ACTIVE);
      expect(result[1].status).toBe(EntityStatus.INACTIVE);
    });

    it('should include portfolio risk levels', async () => {
      const accountsWithRiskLevels: GetMyAccountsResult = [
        {
          id: 'ACC-00000006',
          name: 'Low Risk Account',
          status: EntityStatus.ACTIVE,
          portfolio: {
            id: 'PTF-00000002',
            name: 'Conservative Portfolio',
            riskLevel: RiskLevel.LOW,
          },
        },
        {
          id: 'ACC-00000007',
          name: 'High Risk Account',
          status: EntityStatus.ACTIVE,
          portfolio: {
            id: 'PTF-00000003',
            name: 'Aggressive Portfolio',
            riskLevel: RiskLevel.HIGH,
          },
        },
      ];

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        accountsWithRiskLevels,
      );

      const query = new GetMyAccountsQuery('USR-00000004');
      const result = await handler.execute(query);

      expect(result[0].portfolio?.riskLevel).toBe(RiskLevel.LOW);
      expect(result[1].portfolio?.riskLevel).toBe(RiskLevel.HIGH);
    });

    it('should propagate repository errors', async () => {
      accountRepository.findByUserIdWithPortfolios.mockRejectedValue(
        new Error('Database connection failed'),
      );

      const query = new GetMyAccountsQuery('USR-00000001');

      await expect(handler.execute(query)).rejects.toThrow(
        'Database connection failed',
      );
    });
  });
});

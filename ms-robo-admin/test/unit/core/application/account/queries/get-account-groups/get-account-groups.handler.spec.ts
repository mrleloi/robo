import { GetAccountGroupsHandler } from '@core/application/account/queries/get-account-groups/get-account-groups.handler';
import { GetAccountGroupsQuery } from '@core/application/account/queries/get-account-groups/get-account-groups.query';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import { createMockAccountGroupRepository } from '@test/helpers';

describe('GetAccountGroupsHandler', () => {
  let handler: GetAccountGroupsHandler;
  let accountGroupRepository: jest.Mocked<AccountGroupRepository>;

  const mockAccountGroups = [
    {
      id: 'GRP-001',
      name: 'default',
      displayName: 'Default Group',
      description: 'Default account group',
      isDefault: true,
      category: 'RETAIL',
      tradeSource: 'ONLINE',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'GRP-002',
      name: 'premium',
      displayName: 'Premium Group',
      description: 'Premium account group',
      isDefault: false,
      category: 'PREMIUM',
      tradeSource: 'MANUAL',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    accountGroupRepository = createMockAccountGroupRepository();

    handler = new GetAccountGroupsHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should return paginated account groups', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 });
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: undefined,
          sortOptions: undefined,
        },
      );
    });

    it('should apply filter options', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery(
        { page: 1, limit: 10 },
        { category: 'RETAIL', tradeSource: 'ONLINE' },
      );
      accountGroupRepository.findAllWithPagination.mockResolvedValue([
        mockAccountGroups[0],
      ] as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: { category: 'RETAIL', tradeSource: 'ONLINE' },
          sortOptions: undefined,
        },
      );
    });

    it('should apply sort options', async () => {
      // Arrange
      const sortOptions = [{ orderBy: 'name', order: 'ASC' as const }];
      const query = new GetAccountGroupsQuery(
        { page: 1, limit: 10 },
        null,
        sortOptions,
      );
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: null,
          sortOptions: [{ orderBy: 'name', order: 'ASC' }],
        },
      );
    });

    it('should return empty array when no groups found', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 });
      accountGroupRepository.findAllWithPagination.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should pass all parameters to repository', async () => {
      // Arrange
      const sortOptions = [
        { orderBy: 'createdAt', order: 'DESC' as const },
        { orderBy: 'name', order: 'ASC' as const },
      ];
      const query = new GetAccountGroupsQuery(
        { page: 2, limit: 20 },
        { category: 'PREMIUM' },
        sortOptions,
      );
      accountGroupRepository.findAllWithPagination.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 2, limit: 20 },
          filterOptions: { category: 'PREMIUM' },
          sortOptions: [
            { orderBy: 'createdAt', order: 'DESC' },
            { orderBy: 'name', order: 'ASC' },
          ],
        },
      );
    });
  });
});

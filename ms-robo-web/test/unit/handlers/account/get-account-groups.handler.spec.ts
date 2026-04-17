import { GetAccountGroupsHandler } from '@core/application/account/queries/get-account-groups/get-account-groups.handler';
import { GetAccountGroupsQuery } from '@core/application/account/queries/get-account-groups/get-account-groups.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('GetAccountGroupsHandler', () => {
  let handler: GetAccountGroupsHandler;
  let accountGroupRepository: any;

  beforeEach(() => {
    accountGroupRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findAllWithPagination: jest.fn(),
    };
    handler = new GetAccountGroupsHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should return paginated account groups', async () => {
      const accountGroups = [
        TestBuilder.createAccountGroup({
          id: 'ag-1',
          name: 'Group 1',
          category: 'managed',
          tradeSource: 'api',
        }),
        TestBuilder.createAccountGroup({
          id: 'ag-2',
          name: 'Group 2',
          category: 'cash',
          tradeSource: 'manual',
        }),
      ];

      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        accountGroups,
      );

      const query = new GetAccountGroupsQuery({
        page: 1,
        limit: 10,
      });
      const result = await handler.execute(query);

      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: undefined,
          sortOptions: undefined,
        },
      );
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('ag-1');
      expect(result[1].id).toBe('ag-2');
    });

    it('should pass filter options to repository', async () => {
      accountGroupRepository.findAllWithPagination.mockResolvedValue([]);

      const query = new GetAccountGroupsQuery(
        { page: 1, limit: 10 },
        { category: 'managed', tradeSource: 'api' },
      );
      await handler.execute(query);

      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: { category: 'managed', tradeSource: 'api' },
          sortOptions: undefined,
        },
      );
    });

    it('should pass sort options to repository', async () => {
      accountGroupRepository.findAllWithPagination.mockResolvedValue([]);

      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 }, null, [
        { orderBy: 'name', order: 'ASC' },
      ]);
      await handler.execute(query);

      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: null,
          sortOptions: [{ orderBy: 'name', order: 'ASC' }],
        },
      );
    });

    it('should return empty array when no account groups found', async () => {
      accountGroupRepository.findAllWithPagination.mockResolvedValue([]);

      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 });
      const result = await handler.execute(query);

      expect(result).toEqual([]);
    });

    it('should pass all options together', async () => {
      const accountGroups = [
        TestBuilder.createAccountGroup({
          id: 'ag-1',
          name: 'Cash Group',
          category: 'cash',
        }),
      ];

      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        accountGroups,
      );

      const query = new GetAccountGroupsQuery(
        { page: 2, limit: 5 },
        { category: 'cash' },
        [{ orderBy: 'createdAt', order: 'DESC' }],
      );
      const result = await handler.execute(query);

      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 2, limit: 5 },
          filterOptions: { category: 'cash' },
          sortOptions: [{ orderBy: 'createdAt', order: 'DESC' }],
        },
      );
      expect(result).toHaveLength(1);
    });
  });
});

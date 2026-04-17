import { GetAccountGroupsHandler } from './get-account-groups.handler';
import { GetAccountGroupsQuery } from './get-account-groups.query';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import type { AccountGroupEntity } from '@persistence/entities';

describe('GetAccountGroupsHandler', () => {
  let handler: GetAccountGroupsHandler;
  let accountGroupRepository: jest.Mocked<AccountGroupRepository>;

  const mockAccountGroups: AccountGroupEntity[] = [
    {
      id: 'ACCGRP-00000001',
      name: 'Cash Account Group',
      category: 'Cash',
      tradeSource: 'UTRADE',
      createdBy: 'system',
      createdAt: new Date(),
      createdIp: '127.0.0.1',
      updatedBy: null,
      updatedAt: null,
      updatedIp: null,
      deletedAt: null,
    } as AccountGroupEntity,
    {
      id: 'ACCGRP-00000002',
      name: 'Margin Account Group',
      category: 'Margin',
      tradeSource: 'UTRADE',
      createdBy: 'system',
      createdAt: new Date(),
      createdIp: '127.0.0.1',
      updatedBy: null,
      updatedAt: null,
      updatedIp: null,
      deletedAt: null,
    } as AccountGroupEntity,
  ];

  beforeEach(() => {
    accountGroupRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findDefault: jest.fn(),
      findAll: jest.fn(),
      findAllWithPagination: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as jest.Mocked<AccountGroupRepository>;

    handler = new GetAccountGroupsHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should return account groups with pagination options', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 });
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('ACCGRP-00000001');
      expect(result[0].name).toBe('Cash Account Group');
      expect(result[1].id).toBe('ACCGRP-00000002');
      expect(result[1].name).toBe('Margin Account Group');
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: undefined,
          sortOptions: undefined,
        },
      );
    });

    it('should pass filter options to repository', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery(
        { page: 1, limit: 10 },
        { category: 'Cash' },
      );
      accountGroupRepository.findAllWithPagination.mockResolvedValue([
        mockAccountGroups[0],
      ]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].category).toBe('Cash');
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: { category: 'Cash' },
          sortOptions: undefined,
        },
      );
    });

    it('should pass tradeSource filter option to repository', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery(
        { page: 1, limit: 10 },
        { tradeSource: 'UTRADE' },
      );
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: { tradeSource: 'UTRADE' },
          sortOptions: undefined,
        },
      );
    });

    it('should pass sort options to repository', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 }, null, [
        { orderBy: 'name', order: 'ASC' },
      ]);
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups,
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

    it('should return empty array when no account groups found', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 });
      accountGroupRepository.findAllWithPagination.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle multiple sort options', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 1, limit: 10 }, null, [
        { orderBy: 'category', order: 'ASC' },
        { orderBy: 'name', order: 'DESC' },
      ]);
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: null,
          sortOptions: [
            { orderBy: 'category', order: 'ASC' },
            { orderBy: 'name', order: 'DESC' },
          ],
        },
      );
    });

    it('should handle different page sizes', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery({ page: 2, limit: 5 });
      accountGroupRepository.findAllWithPagination.mockResolvedValue(
        mockAccountGroups,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 2, limit: 5 },
          filterOptions: undefined,
          sortOptions: undefined,
        },
      );
    });

    it('should handle combined filter and sort options', async () => {
      // Arrange
      const query = new GetAccountGroupsQuery(
        { page: 1, limit: 10 },
        { category: 'Cash', tradeSource: 'UTRADE' },
        [{ orderBy: 'name', order: 'ASC' }],
      );
      accountGroupRepository.findAllWithPagination.mockResolvedValue([
        mockAccountGroups[0],
      ]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(accountGroupRepository.findAllWithPagination).toHaveBeenCalledWith(
        {
          paginationOptions: { page: 1, limit: 10 },
          filterOptions: { category: 'Cash', tradeSource: 'UTRADE' },
          sortOptions: [{ orderBy: 'name', order: 'ASC' }],
        },
      );
    });
  });
});

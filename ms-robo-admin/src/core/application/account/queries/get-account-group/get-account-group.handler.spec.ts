import { GetAccountGroupHandler } from './get-account-group.handler';
import { GetAccountGroupQuery } from './get-account-group.query';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import type { AccountGroupEntity } from '@persistence/entities';

describe('GetAccountGroupHandler', () => {
  let handler: GetAccountGroupHandler;
  let accountGroupRepository: jest.Mocked<AccountGroupRepository>;

  const mockAccountGroup: AccountGroupEntity = {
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
  } as AccountGroupEntity;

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

    handler = new GetAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should return account group when found', async () => {
      // Arrange
      const query = new GetAccountGroupQuery('ACCGRP-00000001');
      accountGroupRepository.findById.mockResolvedValue(mockAccountGroup);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result?.id).toBe('ACCGRP-00000001');
      expect(result?.name).toBe('Cash Account Group');
      expect(result?.category).toBe('Cash');
      expect(result?.tradeSource).toBe('UTRADE');
      expect(accountGroupRepository.findById).toHaveBeenCalledWith(
        'ACCGRP-00000001',
      );
    });

    it('should return null when account group is not found', async () => {
      // Arrange
      const query = new GetAccountGroupQuery('ACCGRP-99999999');
      accountGroupRepository.findById.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
      expect(accountGroupRepository.findById).toHaveBeenCalledWith(
        'ACCGRP-99999999',
      );
    });

    it('should call repository with correct id', async () => {
      // Arrange
      const testId = 'ACCGRP-12345678';
      const query = new GetAccountGroupQuery(testId);
      accountGroupRepository.findById.mockResolvedValue(null);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findById).toHaveBeenCalledTimes(1);
      expect(accountGroupRepository.findById).toHaveBeenCalledWith(testId);
    });
  });
});

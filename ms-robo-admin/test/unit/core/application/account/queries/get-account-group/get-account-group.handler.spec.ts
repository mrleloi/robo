import { GetAccountGroupHandler } from '@core/application/account/queries/get-account-group/get-account-group.handler';
import { GetAccountGroupQuery } from '@core/application/account/queries/get-account-group/get-account-group.query';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import { createMockAccountGroupRepository } from '@test/helpers';

describe('GetAccountGroupHandler', () => {
  let handler: GetAccountGroupHandler;
  let accountGroupRepository: jest.Mocked<AccountGroupRepository>;

  const mockAccountGroup = {
    id: 'GRP-001',
    name: 'default',
    displayName: 'Default Group',
    description: 'Default account group',
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    accountGroupRepository = createMockAccountGroupRepository();

    handler = new GetAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should return account group by ID', async () => {
      // Arrange
      const query = new GetAccountGroupQuery('GRP-001');
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result!.id).toBe('GRP-001');
      expect(result!.name).toBe('default');
      expect(accountGroupRepository.findById).toHaveBeenCalledWith('GRP-001');
    });

    it('should return null when account group not found', async () => {
      // Arrange
      const query = new GetAccountGroupQuery('GRP-NONEXISTENT');
      accountGroupRepository.findById.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
    });

    it('should pass query ID to repository', async () => {
      // Arrange
      const query = new GetAccountGroupQuery('GRP-12345');
      accountGroupRepository.findById.mockResolvedValue(null);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountGroupRepository.findById).toHaveBeenCalledWith('GRP-12345');
      expect(accountGroupRepository.findById).toHaveBeenCalledTimes(1);
    });

    it('should return account group with all properties', async () => {
      // Arrange
      const query = new GetAccountGroupQuery('GRP-001');
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toMatchObject({
        id: 'GRP-001',
        name: 'default',
        displayName: 'Default Group',
        description: 'Default account group',
        isDefault: true,
      });
    });
  });
});

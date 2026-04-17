import { GetAccountGroupHandler } from '@core/application/account/queries/get-account-group/get-account-group.handler';
import { GetAccountGroupQuery } from '@core/application/account/queries/get-account-group/get-account-group.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('GetAccountGroupHandler', () => {
  let handler: GetAccountGroupHandler;
  let accountGroupRepository: any;

  beforeEach(() => {
    accountGroupRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    handler = new GetAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should return account group when found', async () => {
      const accountGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'managed',
        tradeSource: 'api',
      });

      accountGroupRepository.findById.mockResolvedValue(accountGroup);

      const query = new GetAccountGroupQuery('ag-123');
      const result = await handler.execute(query);

      expect(accountGroupRepository.findById).toHaveBeenCalledWith('ag-123');
      expect(result).toEqual(accountGroup);
      expect(result?.id).toBe('ag-123');
      expect(result?.name).toBe('Investment Group');
    });

    it('should return null when account group not found', async () => {
      accountGroupRepository.findById.mockResolvedValue(null);

      const query = new GetAccountGroupQuery('non-existent-id');
      const result = await handler.execute(query);

      expect(accountGroupRepository.findById).toHaveBeenCalledWith(
        'non-existent-id',
      );
      expect(result).toBeNull();
    });

    it('should return account group with all fields populated', async () => {
      const accountGroup = TestBuilder.createAccountGroup({
        id: 'ag-456',
        name: 'Cash Group',
        category: 'cash',
        tradeSource: 'manual',
      });

      accountGroupRepository.findById.mockResolvedValue(accountGroup);

      const query = new GetAccountGroupQuery('ag-456');
      const result = await handler.execute(query);

      expect(result?.category).toBe('cash');
      expect(result?.tradeSource).toBe('manual');
    });
  });
});

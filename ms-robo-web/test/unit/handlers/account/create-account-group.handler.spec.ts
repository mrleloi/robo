import { CreateAccountGroupHandler } from '@core/application/account/commands/create-account-group/create-account-group.handler';
import { CreateAccountGroupCommand } from '@core/application/account/commands/create-account-group/create-account-group.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';

describe('CreateAccountGroupHandler', () => {
  let handler: CreateAccountGroupHandler;
  let accountGroupRepository: any;
  let idGenerator: IdGeneratorPort;
  let mockGenerate: jest.Mock;

  beforeEach(() => {
    mockGenerate = jest.fn();
    accountGroupRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      create: jest.fn(),
    };
    idGenerator = {
      generate: mockGenerate,
      generateBatch: jest.fn(),
    } as unknown as IdGeneratorPort;
    handler = new CreateAccountGroupHandler(
      accountGroupRepository,
      idGenerator,
    );
  });

  describe('execute', () => {
    it('should create account group successfully', async () => {
      const savedAccountGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'managed',
        tradeSource: 'api',
      });

      mockGenerate.mockResolvedValue('ag-123');
      accountGroupRepository.create.mockResolvedValue(savedAccountGroup);

      const command = new CreateAccountGroupCommand(
        'Investment Group',
        'managed',
        'api',
      );
      const result = await handler.execute(command);

      expect(mockGenerate).toHaveBeenCalledWith('AccountGroup');
      expect(accountGroupRepository.create).toHaveBeenCalledWith({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'managed',
        tradeSource: 'api',
      });
      expect(result.id).toBe('ag-123');
      expect(result.name).toBe('Investment Group');
      expect(result.category).toBe('managed');
      expect(result.tradeSource).toBe('api');
    });

    it('should create account group with different categories', async () => {
      const savedAccountGroup = TestBuilder.createAccountGroup({
        id: 'ag-456',
        name: 'Cash Group',
        category: 'cash',
        tradeSource: 'manual',
      });

      mockGenerate.mockResolvedValue('ag-456');
      accountGroupRepository.create.mockResolvedValue(savedAccountGroup);

      const command = new CreateAccountGroupCommand(
        'Cash Group',
        'cash',
        'manual',
      );
      const result = await handler.execute(command);

      expect(result.category).toBe('cash');
      expect(result.tradeSource).toBe('manual');
    });

    it('should generate unique ID for each account group', async () => {
      mockGenerate.mockResolvedValueOnce('ag-1').mockResolvedValueOnce('ag-2');

      accountGroupRepository.create.mockImplementation((data: any) =>
        Promise.resolve(TestBuilder.createAccountGroup(data)),
      );

      const command1 = new CreateAccountGroupCommand(
        'Group 1',
        'managed',
        'api',
      );
      const command2 = new CreateAccountGroupCommand(
        'Group 2',
        'cash',
        'manual',
      );

      const result1 = await handler.execute(command1);
      const result2 = await handler.execute(command2);

      expect(result1.id).toBe('ag-1');
      expect(result2.id).toBe('ag-2');
      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });
  });
});

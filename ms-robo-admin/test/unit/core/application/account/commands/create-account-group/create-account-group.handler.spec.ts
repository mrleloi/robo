import { CreateAccountGroupHandler } from '@core/application/account/commands/create-account-group/create-account-group.handler';
import { CreateAccountGroupCommand } from '@core/application/account/commands/create-account-group/create-account-group.command';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import {
  createMockAccountGroupRepository,
  createMockIdGeneratorPort,
} from '@test/helpers';

describe('CreateAccountGroupHandler', () => {
  let handler: CreateAccountGroupHandler;
  let accountGroupRepository: jest.Mocked<AccountGroupRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const mockAccountGroup = {
    id: 'AGR-00000001',
    name: 'Test Account Group',
    category: 'INVESTMENT',
    tradeSource: 'DIRECT',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  beforeEach(() => {
    accountGroupRepository = createMockAccountGroupRepository();

    idGenerator = createMockIdGeneratorPort();

    handler = new CreateAccountGroupHandler(
      accountGroupRepository,
      idGenerator,
    );
  });

  describe('execute', () => {
    it('should create account group successfully', async () => {
      // Arrange
      const command = new CreateAccountGroupCommand(
        'Test Account Group',
        'INVESTMENT',
        'DIRECT',
      );

      idGenerator.generate.mockResolvedValue('AGR-00000001');
      accountGroupRepository.create.mockResolvedValue(mockAccountGroup as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('AGR-00000001');
      expect(result.name).toBe('Test Account Group');
      expect(result.category).toBe('INVESTMENT');
      expect(result.tradeSource).toBe('DIRECT');
    });

    it('should generate ID using EntityTypes.ACCOUNT_GROUP', async () => {
      // Arrange
      const command = new CreateAccountGroupCommand(
        'Test Account Group',
        'INVESTMENT',
        'DIRECT',
      );

      idGenerator.generate.mockResolvedValue('AGR-00000001');
      accountGroupRepository.create.mockResolvedValue(mockAccountGroup as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith(
        EntityTypes.ACCOUNT_GROUP,
      );
    });

    it('should call repository.create with correct data', async () => {
      // Arrange
      const command = new CreateAccountGroupCommand(
        'My Account Group',
        'SAVINGS',
        'BROKER',
      );

      idGenerator.generate.mockResolvedValue('AGR-00000002');
      accountGroupRepository.create.mockResolvedValue({
        ...mockAccountGroup,
        id: 'AGR-00000002',
        name: 'My Account Group',
        category: 'SAVINGS',
        tradeSource: 'BROKER',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountGroupRepository.create).toHaveBeenCalledWith({
        id: 'AGR-00000002',
        name: 'My Account Group',
        category: 'SAVINGS',
        tradeSource: 'BROKER',
      });
    });

    it('should return the created account group entity', async () => {
      // Arrange
      const command = new CreateAccountGroupCommand(
        'New Group',
        'TRADING',
        'API',
      );

      const expectedResult = {
        ...mockAccountGroup,
        id: 'AGR-00000003',
        name: 'New Group',
        category: 'TRADING',
        tradeSource: 'API',
      };

      idGenerator.generate.mockResolvedValue('AGR-00000003');
      accountGroupRepository.create.mockResolvedValue(expectedResult as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toEqual(expectedResult);
    });
  });
});

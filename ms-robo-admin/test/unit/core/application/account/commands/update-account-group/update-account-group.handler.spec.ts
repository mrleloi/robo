import { NotFoundException } from '@nestjs/common';
import { UpdateAccountGroupHandler } from '@core/application/account/commands/update-account-group/update-account-group.handler';
import { UpdateAccountGroupCommand } from '@core/application/account/commands/update-account-group/update-account-group.command';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import { createMockAccountGroupRepository } from '@test/helpers';

describe('UpdateAccountGroupHandler', () => {
  let handler: UpdateAccountGroupHandler;
  let accountGroupRepository: jest.Mocked<AccountGroupRepository>;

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

    handler = new UpdateAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should update account group name successfully', async () => {
      // Arrange
      const command = new UpdateAccountGroupCommand(
        'AGR-00000001',
        'Updated Name',
        undefined,
        undefined,
      );

      const updatedGroup = { ...mockAccountGroup, name: 'Updated Name' };
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.update.mockResolvedValue(updatedGroup as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('Updated Name');
      expect(accountGroupRepository.update).toHaveBeenCalledWith(
        'AGR-00000001',
        {
          name: 'Updated Name',
        },
      );
    });

    it('should update account group category successfully', async () => {
      // Arrange
      const command = new UpdateAccountGroupCommand(
        'AGR-00000001',
        undefined,
        'SAVINGS',
        undefined,
      );

      const updatedGroup = { ...mockAccountGroup, category: 'SAVINGS' };
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.update.mockResolvedValue(updatedGroup as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.category).toBe('SAVINGS');
      expect(accountGroupRepository.update).toHaveBeenCalledWith(
        'AGR-00000001',
        {
          category: 'SAVINGS',
        },
      );
    });

    it('should update account group tradeSource successfully', async () => {
      // Arrange
      const command = new UpdateAccountGroupCommand(
        'AGR-00000001',
        undefined,
        undefined,
        'BROKER',
      );

      const updatedGroup = { ...mockAccountGroup, tradeSource: 'BROKER' };
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.update.mockResolvedValue(updatedGroup as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.tradeSource).toBe('BROKER');
      expect(accountGroupRepository.update).toHaveBeenCalledWith(
        'AGR-00000001',
        {
          tradeSource: 'BROKER',
        },
      );
    });

    it('should update multiple fields at once', async () => {
      // Arrange
      const command = new UpdateAccountGroupCommand(
        'AGR-00000001',
        'New Name',
        'TRADING',
        'API',
      );

      const updatedGroup = {
        ...mockAccountGroup,
        name: 'New Name',
        category: 'TRADING',
        tradeSource: 'API',
      };
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.update.mockResolvedValue(updatedGroup as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('New Name');
      expect(result.category).toBe('TRADING');
      expect(result.tradeSource).toBe('API');
      expect(accountGroupRepository.update).toHaveBeenCalledWith(
        'AGR-00000001',
        {
          name: 'New Name',
          category: 'TRADING',
          tradeSource: 'API',
        },
      );
    });

    it('should throw NotFoundException when account group does not exist', async () => {
      // Arrange
      const command = new UpdateAccountGroupCommand(
        'AGR-99999999',
        'New Name',
        undefined,
        undefined,
      );

      accountGroupRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      await expect(handler.execute(command)).rejects.toThrow(
        'Account group with ID AGR-99999999 not found',
      );
      expect(accountGroupRepository.update).not.toHaveBeenCalled();
    });

    it('should call update with empty object when no fields provided', async () => {
      // Arrange
      const command = new UpdateAccountGroupCommand(
        'AGR-00000001',
        undefined,
        undefined,
        undefined,
      );

      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.update.mockResolvedValue(mockAccountGroup as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountGroupRepository.update).toHaveBeenCalledWith(
        'AGR-00000001',
        {},
      );
    });
  });
});

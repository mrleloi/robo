import { NotFoundException } from '@nestjs/common';
import { UpdateAccountGroupHandler } from '@core/application/account/commands/update-account-group/update-account-group.handler';
import { UpdateAccountGroupCommand } from '@core/application/account/commands/update-account-group/update-account-group.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('UpdateAccountGroupHandler', () => {
  let handler: UpdateAccountGroupHandler;
  let accountGroupRepository: any;

  beforeEach(() => {
    accountGroupRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    handler = new UpdateAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should update account group name successfully', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Old Name',
        category: 'managed',
        tradeSource: 'api',
      });
      const updatedGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'New Name',
        category: 'managed',
        tradeSource: 'api',
      });

      accountGroupRepository.findById.mockResolvedValue(existingGroup);
      accountGroupRepository.update.mockResolvedValue(updatedGroup);

      const command = new UpdateAccountGroupCommand('ag-123', 'New Name');
      const result = await handler.execute(command);

      expect(accountGroupRepository.findById).toHaveBeenCalledWith('ag-123');
      expect(accountGroupRepository.update).toHaveBeenCalledWith('ag-123', {
        name: 'New Name',
      });
      expect(result.name).toBe('New Name');
    });

    it('should update account group category', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'managed',
        tradeSource: 'api',
      });
      const updatedGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'cash',
        tradeSource: 'api',
      });

      accountGroupRepository.findById.mockResolvedValue(existingGroup);
      accountGroupRepository.update.mockResolvedValue(updatedGroup);

      const command = new UpdateAccountGroupCommand(
        'ag-123',
        undefined,
        'cash',
      );
      const result = await handler.execute(command);

      expect(accountGroupRepository.update).toHaveBeenCalledWith('ag-123', {
        category: 'cash',
      });
      expect(result.category).toBe('cash');
    });

    it('should update account group tradeSource', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'managed',
        tradeSource: 'api',
      });
      const updatedGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
        category: 'managed',
        tradeSource: 'manual',
      });

      accountGroupRepository.findById.mockResolvedValue(existingGroup);
      accountGroupRepository.update.mockResolvedValue(updatedGroup);

      const command = new UpdateAccountGroupCommand(
        'ag-123',
        undefined,
        undefined,
        'manual',
      );
      const result = await handler.execute(command);

      expect(accountGroupRepository.update).toHaveBeenCalledWith('ag-123', {
        tradeSource: 'manual',
      });
      expect(result.tradeSource).toBe('manual');
    });

    it('should update multiple fields at once', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Old Name',
        category: 'managed',
        tradeSource: 'api',
      });
      const updatedGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'New Name',
        category: 'cash',
        tradeSource: 'manual',
      });

      accountGroupRepository.findById.mockResolvedValue(existingGroup);
      accountGroupRepository.update.mockResolvedValue(updatedGroup);

      const command = new UpdateAccountGroupCommand(
        'ag-123',
        'New Name',
        'cash',
        'manual',
      );
      const result = await handler.execute(command);

      expect(accountGroupRepository.update).toHaveBeenCalledWith('ag-123', {
        name: 'New Name',
        category: 'cash',
        tradeSource: 'manual',
      });
      expect(result.name).toBe('New Name');
      expect(result.category).toBe('cash');
      expect(result.tradeSource).toBe('manual');
    });

    it('should throw NotFoundException when account group does not exist', async () => {
      accountGroupRepository.findById.mockResolvedValue(null);

      const command = new UpdateAccountGroupCommand(
        'non-existent-id',
        'New Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      expect(accountGroupRepository.update).not.toHaveBeenCalled();
    });

    it('should not update fields that are not provided', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Original Name',
        category: 'managed',
        tradeSource: 'api',
      });

      accountGroupRepository.findById.mockResolvedValue(existingGroup);
      accountGroupRepository.update.mockResolvedValue(existingGroup);

      const command = new UpdateAccountGroupCommand('ag-123');
      await handler.execute(command);

      expect(accountGroupRepository.update).toHaveBeenCalledWith('ag-123', {});
    });
  });
});

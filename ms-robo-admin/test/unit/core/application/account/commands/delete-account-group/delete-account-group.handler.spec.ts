import { NotFoundException } from '@nestjs/common';
import { DeleteAccountGroupHandler } from '@core/application/account/commands/delete-account-group/delete-account-group.handler';
import { DeleteAccountGroupCommand } from '@core/application/account/commands/delete-account-group/delete-account-group.command';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import { createMockAccountGroupRepository } from '@test/helpers';

describe('DeleteAccountGroupHandler', () => {
  let handler: DeleteAccountGroupHandler;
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

    handler = new DeleteAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should delete account group successfully when it exists', async () => {
      // Arrange
      const command = new DeleteAccountGroupCommand('AGR-00000001');
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountGroupRepository.findById).toHaveBeenCalledWith(
        'AGR-00000001',
      );
      expect(accountGroupRepository.softDelete).toHaveBeenCalledWith(
        'AGR-00000001',
      );
    });

    it('should throw NotFoundException when account group does not exist', async () => {
      // Arrange
      const command = new DeleteAccountGroupCommand('AGR-99999999');
      accountGroupRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      await expect(handler.execute(command)).rejects.toThrow(
        'Account group with ID AGR-99999999 not found',
      );
      expect(accountGroupRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should not call softDelete when account group is not found', async () => {
      // Arrange
      const command = new DeleteAccountGroupCommand('AGR-00000000');
      accountGroupRepository.findById.mockResolvedValue(null);

      // Act
      try {
        await handler.execute(command);
      } catch {
        // Expected
      }

      // Assert
      expect(accountGroupRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should return void on successful deletion', async () => {
      // Arrange
      const command = new DeleteAccountGroupCommand('AGR-00000001');
      accountGroupRepository.findById.mockResolvedValue(
        mockAccountGroup as any,
      );
      accountGroupRepository.softDelete.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeUndefined();
    });
  });
});

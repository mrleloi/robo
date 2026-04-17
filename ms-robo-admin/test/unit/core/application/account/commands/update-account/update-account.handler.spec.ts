import { UpdateAccountHandler } from '@core/application/account/commands/update-account/update-account.handler';
import { UpdateAccountCommand } from '@core/application/account/commands/update-account/update-account.command';
import { AccountRepository } from '@persistence/repositories/abstracts';
import { createMockAccountRepository } from '@test/helpers';
import {
  AccountNotFoundError,
  AccountAccessDeniedError,
} from '@core/domain/account/errors';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('UpdateAccountHandler', () => {
  let handler: UpdateAccountHandler;
  let accountRepository: jest.Mocked<AccountRepository>;

  const mockAccount = {
    id: 'ACC-00000001',
    name: 'Test Account',
    status: 'ACTIVE',
    userId: 'USR-00000001',
    updatedBy: null,
    updatedIp: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  beforeEach(() => {
    accountRepository = createMockAccountRepository();

    handler = new UpdateAccountHandler(accountRepository);
  });

  describe('execute', () => {
    it('should update account name successfully when user owns the account', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-00000001',
        'USR-00000001',
        'Updated Account Name',
        undefined,
        undefined,
      );

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue({
        ...mockAccount,
        name: 'Updated Account Name',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('Updated Account Name');
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'ACC-00000001',
        'USR-00000001',
      );
      expect(accountRepository.update).toHaveBeenCalledWith('ACC-00000001', {
        name: 'Updated Account Name',
      });
    });

    it('should update updatedBy and updatedIp', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-00000001',
        'USR-00000001',
        undefined,
        'admin-user',
        '192.168.1.1',
      );

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue({
        ...mockAccount,
        updatedBy: 'admin-user',
        updatedIp: '192.168.1.1',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.updatedBy).toBe('admin-user');
      expect(result.updatedIp).toBe('192.168.1.1');
      expect(accountRepository.update).toHaveBeenCalledWith('ACC-00000001', {
        updatedBy: 'admin-user',
        updatedIp: '192.168.1.1',
      });
    });

    it('should update all fields at once', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-00000001',
        'USR-00000001',
        'New Account Name',
        'updater',
        TEST_IPS.DEFAULT,
      );

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue({
        ...mockAccount,
        name: 'New Account Name',
        updatedBy: 'updater',
        updatedIp: TEST_IPS.DEFAULT,
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(accountRepository.update).toHaveBeenCalledWith('ACC-00000001', {
        name: 'New Account Name',
        updatedBy: 'updater',
        updatedIp: TEST_IPS.DEFAULT,
      });
      expect(result.name).toBe('New Account Name');
    });

    it('should throw AccountNotFoundError when account does not exist', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-99999999',
        'USR-00000001',
        'New Name',
        undefined,
        undefined,
      );

      accountRepository.isOwnedByUser.mockResolvedValue(false);
      accountRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundError,
      );
      expect(accountRepository.update).not.toHaveBeenCalled();
    });

    it('should throw AccountAccessDeniedError when user does not own the account', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-00000001',
        'USR-00000002', // Different user
        'New Name',
        undefined,
        undefined,
      );

      accountRepository.isOwnedByUser.mockResolvedValue(false);
      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        AccountAccessDeniedError,
      );
      expect(accountRepository.update).not.toHaveBeenCalled();
    });

    it('should call update with empty object when no fields provided', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-00000001',
        'USR-00000001',
        undefined,
        undefined,
        undefined,
      );

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(mockAccount as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.update).toHaveBeenCalledWith('ACC-00000001', {});
    });

    it('should check ownership before checking existence', async () => {
      // Arrange
      const command = new UpdateAccountCommand(
        'ACC-00000001',
        'USR-00000001',
        'New Name',
        undefined,
        undefined,
      );

      const callOrder: string[] = [];
      accountRepository.isOwnedByUser.mockImplementation(async () => {
        callOrder.push('isOwnedByUser');
        return false;
      });
      accountRepository.findById.mockImplementation(async () => {
        callOrder.push('findById');
        return null;
      });

      // Act
      try {
        await handler.execute(command);
      } catch {
        // Expected
      }

      // Assert - isOwnedByUser should be called first
      expect(callOrder[0]).toBe('isOwnedByUser');
      expect(callOrder[1]).toBe('findById');
    });
  });
});

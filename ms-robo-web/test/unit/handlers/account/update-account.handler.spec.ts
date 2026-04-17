import { UpdateAccountHandler } from '@core/application/account/commands/update-account/update-account.handler';
import { UpdateAccountCommand } from '@core/application/account/commands/update-account/update-account.command';
import {
  TestBuilder,
  TEST_IP_LAN,
  TEST_IP_PRIVATE,
} from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  AccountNotFoundError,
  AccountAccessDeniedError,
} from '@core/domain/account/errors';

describe('UpdateAccountHandler', () => {
  let handler: UpdateAccountHandler;
  let accountRepository: any;

  beforeEach(() => {
    accountRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      isOwnedByUser: jest.fn(),
      update: jest.fn(),
    };
    handler = new UpdateAccountHandler(accountRepository);
  });

  describe('execute', () => {
    it('should update account name when user owns the account', async () => {
      const updatedAccount = TestBuilder.createAccount({
        id: 'acc-123',
        name: 'New Name',
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(updatedAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        'New Name',
      );
      const result = await handler.execute(command);

      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'acc-123',
        'user-123',
      );
      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {
        name: 'New Name',
      });
      expect(result.name).toBe('New Name');
    });

    it('should update account with updatedBy and updatedIp', async () => {
      const updatedAccount = TestBuilder.createAccount({
        id: 'acc-123',
        name: 'My Account',
        updatedBy: 'admin-user',
        updatedIp: TEST_IP_LAN,
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(updatedAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        undefined,
        'admin-user',
        TEST_IP_LAN,
      );
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {
        updatedBy: 'admin-user',
        updatedIp: TEST_IP_LAN,
      });
    });

    it('should throw AccountNotFoundError when account does not exist', async () => {
      accountRepository.isOwnedByUser.mockResolvedValue(false);
      accountRepository.findById.mockResolvedValue(null);

      const command = new UpdateAccountCommand(
        'non-existent-acc',
        'user-123',
        'New Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundError,
      );
      expect(accountRepository.update).not.toHaveBeenCalled();
    });

    it('should throw AccountAccessDeniedError when user does not own account', async () => {
      const existingAccount = TestBuilder.createAccount({
        id: 'acc-123',
        name: 'Someone Else Account',
      });

      accountRepository.isOwnedByUser.mockResolvedValue(false);
      accountRepository.findById.mockResolvedValue(existingAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'unauthorized-user',
        'New Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        AccountAccessDeniedError,
      );
      expect(accountRepository.update).not.toHaveBeenCalled();
    });

    it('should update all fields together', async () => {
      const updatedAccount = TestBuilder.createAccount({
        id: 'acc-123',
        name: 'Updated Name',
        updatedBy: 'admin',
        updatedIp: TEST_IP_PRIVATE,
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(updatedAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        'Updated Name',
        'admin',
        TEST_IP_PRIVATE,
      );
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {
        name: 'Updated Name',
        updatedBy: 'admin',
        updatedIp: TEST_IP_PRIVATE,
      });
    });

    it('should not update fields that are not provided', async () => {
      const existingAccount = TestBuilder.createAccount({
        id: 'acc-123',
        name: 'Original Name',
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(existingAccount);

      const command = new UpdateAccountCommand('acc-123', 'user-123');
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {});
    });

    it('should update bank info fields when provided', async () => {
      const updatedAccount = TestBuilder.createAccount({
        id: 'acc-123',
        bankAccountNumber: '9876543210',
        bankName: 'New Bank',
        bankCode: 'NB001',
        beneficiaryName: 'Jane Doe',
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(updatedAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        undefined,
        undefined,
        undefined,
        {
          bankAccountNumber: '9876543210',
          bankName: 'New Bank',
          bankCode: 'NB001',
          beneficiaryName: 'Jane Doe',
        },
      );
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {
        bankAccountNumber: '9876543210',
        bankName: 'New Bank',
        bankCode: 'NB001',
        beneficiaryName: 'Jane Doe',
      });
    });

    it('should update only provided bank info fields', async () => {
      const updatedAccount = TestBuilder.createAccount({
        id: 'acc-123',
        bankName: 'Updated Bank',
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(updatedAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        undefined,
        undefined,
        undefined,
        {
          bankName: 'Updated Bank',
        },
      );
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {
        bankName: 'Updated Bank',
      });
    });

    it('should update name and bank info together', async () => {
      const updatedAccount = TestBuilder.createAccount({
        id: 'acc-123',
        name: 'New Name',
        bankAccountNumber: '1111111111',
      });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(updatedAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        'New Name',
        'admin',
        TEST_IP_LAN,
        {
          bankAccountNumber: '1111111111',
        },
      );
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {
        name: 'New Name',
        bankAccountNumber: '1111111111',
        updatedBy: 'admin',
        updatedIp: TEST_IP_LAN,
      });
    });

    it('should not include bank info fields when bankInfo is provided but fields are undefined', async () => {
      const existingAccount = TestBuilder.createAccount({ id: 'acc-123' });

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      accountRepository.update.mockResolvedValue(existingAccount);

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        undefined,
        undefined,
        undefined,
        {},
      );
      await handler.execute(command);

      expect(accountRepository.update).toHaveBeenCalledWith('acc-123', {});
    });

    it('should check ownership before checking existence', async () => {
      const callOrder: string[] = [];

      accountRepository.isOwnedByUser.mockImplementation(() => {
        callOrder.push('isOwnedByUser');
        return Promise.resolve(false);
      });
      accountRepository.findById.mockImplementation(() => {
        callOrder.push('findById');
        return Promise.resolve(null);
      });

      const command = new UpdateAccountCommand(
        'acc-123',
        'user-123',
        'New Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundError,
      );
      expect(callOrder).toEqual(['isOwnedByUser', 'findById']);
    });
  });
});

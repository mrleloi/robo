import { NotFoundException } from '@nestjs/common';
import { DeleteAccountGroupHandler } from '@core/application/account/commands/delete-account-group/delete-account-group.handler';
import { DeleteAccountGroupCommand } from '@core/application/account/commands/delete-account-group/delete-account-group.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('DeleteAccountGroupHandler', () => {
  let handler: DeleteAccountGroupHandler;
  let accountGroupRepository: any;

  beforeEach(() => {
    accountGroupRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      softDelete: jest.fn(),
    };
    handler = new DeleteAccountGroupHandler(accountGroupRepository);
  });

  describe('execute', () => {
    it('should delete account group successfully', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
        name: 'Investment Group',
      });

      accountGroupRepository.findById.mockResolvedValue(existingGroup);
      accountGroupRepository.softDelete.mockResolvedValue(undefined);

      const command = new DeleteAccountGroupCommand('ag-123');
      await handler.execute(command);

      expect(accountGroupRepository.findById).toHaveBeenCalledWith('ag-123');
      expect(accountGroupRepository.softDelete).toHaveBeenCalledWith('ag-123');
    });

    it('should throw NotFoundException when account group does not exist', async () => {
      accountGroupRepository.findById.mockResolvedValue(null);

      const command = new DeleteAccountGroupCommand('non-existent-id');

      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      expect(accountGroupRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should verify existence before deleting', async () => {
      const existingGroup = TestBuilder.createAccountGroup({
        id: 'ag-123',
      });

      const callOrder: string[] = [];
      accountGroupRepository.findById.mockImplementation(() => {
        callOrder.push('findById');
        return Promise.resolve(existingGroup);
      });
      accountGroupRepository.softDelete.mockImplementation(() => {
        callOrder.push('softDelete');
        return Promise.resolve(undefined);
      });

      const command = new DeleteAccountGroupCommand('ag-123');
      await handler.execute(command);

      expect(callOrder).toEqual(['findById', 'softDelete']);
    });
  });
});

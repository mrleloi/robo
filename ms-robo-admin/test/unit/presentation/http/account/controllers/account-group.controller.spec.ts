import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { setupControllerTest } from '@test/helpers';
import { AccountGroupController } from '@presentation/http/account/controllers/account-group.controller';
import { CreateAccountGroupCommand } from '@core/application/account/commands/create-account-group/create-account-group.command';
import { UpdateAccountGroupCommand } from '@core/application/account/commands/update-account-group/update-account-group.command';
import { DeleteAccountGroupCommand } from '@core/application/account/commands/delete-account-group/delete-account-group.command';
import { GetAccountGroupQuery } from '@core/application/account/queries/get-account-group/get-account-group.query';
import { GetAccountGroupsQuery } from '@core/application/account/queries/get-account-groups/get-account-groups.query';
import type { AccountGroupEntity } from '@persistence/entities';
import {
  CreateAccountGroupDto,
  UpdateAccountGroupDto,
  QueryAccountGroupsDto,
} from '@presentation/http/account/dto';

describe('AccountGroupController', () => {
  let controller: AccountGroupController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockAccountGroup: AccountGroupEntity = {
    id: 'AGR-00000001',
    name: 'Test Group',
    category: 'investment',
    tradeSource: 'manual',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    accounts: [],
  } as unknown as AccountGroupEntity;

  beforeEach(async () => {
    const setup = await setupControllerTest(AccountGroupController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createAccountGroup', () => {
    it('should create account group successfully', async () => {
      const dto: CreateAccountGroupDto = {
        name: 'New Group',
        category: 'savings',
        tradeSource: 'auto',
      };

      commandBus.execute.mockResolvedValue(mockAccountGroup);

      const result = await controller.createAccountGroup(dto);

      expect(result.id).toBe(mockAccountGroup.id);
      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateAccountGroupCommand(dto.name, dto.category, dto.tradeSource),
      );
    });

    it('should propagate command errors', async () => {
      const dto: CreateAccountGroupDto = {
        name: 'Duplicate Name',
        category: 'investment',
        tradeSource: 'manual',
      };

      commandBus.execute.mockRejectedValue(new Error('Name already exists'));

      await expect(controller.createAccountGroup(dto)).rejects.toThrow(
        'Name already exists',
      );
    });
  });

  describe('getAccountGroups', () => {
    it('should return all account groups', async () => {
      const query: QueryAccountGroupsDto = {};

      queryBus.execute.mockResolvedValue([mockAccountGroup]);

      const result = await controller.getAccountGroups(query);

      expect(result).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountGroupsQuery({ page: 1, limit: 10 }, null, null),
      );
    });

    it('should filter by category', async () => {
      const query: QueryAccountGroupsDto = {
        category: 'investment',
      };

      queryBus.execute.mockResolvedValue([mockAccountGroup]);

      await controller.getAccountGroups(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountGroupsQuery(
          { page: 1, limit: 10 },
          { category: 'investment', tradeSource: undefined },
          null,
        ),
      );
    });

    it('should support pagination', async () => {
      const query: QueryAccountGroupsDto = {
        page: 2,
        limit: 20,
      };

      queryBus.execute.mockResolvedValue([]);

      await controller.getAccountGroups(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountGroupsQuery({ page: 2, limit: 20 }, null, null),
      );
    });

    it('should support sorting', async () => {
      const query: QueryAccountGroupsDto = {
        orderBy: 'name',
        order: 'ASC',
      };

      queryBus.execute.mockResolvedValue([mockAccountGroup]);

      await controller.getAccountGroups(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountGroupsQuery({ page: 1, limit: 10 }, null, [
          { orderBy: 'name', order: 'ASC' },
        ]),
      );
    });

    it('should return empty array when no groups', async () => {
      const query: QueryAccountGroupsDto = {};

      queryBus.execute.mockResolvedValue([]);

      const result = await controller.getAccountGroups(query);

      expect(result).toEqual([]);
    });
  });

  describe('getAccountGroup', () => {
    it('should return account group by id', async () => {
      queryBus.execute.mockResolvedValue(mockAccountGroup);

      const result = await controller.getAccountGroup('AGR-00000001');

      expect(result?.id).toBe('AGR-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountGroupQuery('AGR-00000001'),
      );
    });

    it('should return null when not found', async () => {
      queryBus.execute.mockResolvedValue(null);

      const result = await controller.getAccountGroup('AGR-99999999');

      expect(result).toBeNull();
    });
  });

  describe('updateAccountGroup', () => {
    it('should update account group successfully', async () => {
      const dto: UpdateAccountGroupDto = {
        name: 'Updated Name',
        category: 'savings',
        tradeSource: 'auto',
      };

      commandBus.execute.mockResolvedValue({
        ...mockAccountGroup,
        name: 'Updated Name',
      });

      const result = await controller.updateAccountGroup('AGR-00000001', dto);

      expect(result.id).toBe('AGR-00000001');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateAccountGroupCommand(
          'AGR-00000001',
          dto.name,
          dto.category,
          dto.tradeSource,
        ),
      );
    });

    it('should update with partial data', async () => {
      const dto: UpdateAccountGroupDto = {
        name: 'Only Name',
      };

      commandBus.execute.mockResolvedValue(mockAccountGroup);

      await controller.updateAccountGroup('AGR-00000001', dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateAccountGroupCommand(
          'AGR-00000001',
          'Only Name',
          undefined,
          undefined,
        ),
      );
    });

    it('should propagate not found errors', async () => {
      const dto: UpdateAccountGroupDto = {
        name: 'New Name',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Account group not found'),
      );

      await expect(
        controller.updateAccountGroup('AGR-99999999', dto),
      ).rejects.toThrow('Account group not found');
    });
  });

  describe('deleteAccountGroup', () => {
    it('should delete account group successfully', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      await controller.deleteAccountGroup('AGR-00000001');

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeleteAccountGroupCommand('AGR-00000001'),
      );
    });

    it('should propagate not found errors', async () => {
      commandBus.execute.mockRejectedValue(
        new Error('Account group not found'),
      );

      await expect(
        controller.deleteAccountGroup('AGR-99999999'),
      ).rejects.toThrow('Account group not found');
    });
  });
});

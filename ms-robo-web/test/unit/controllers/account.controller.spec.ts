import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus } from '@nestjs/cqrs';
import { AccountController } from '@presentation/http/account/controllers/account.controller';
import { UpdateAccountCommand } from '@core/application/account/commands/update-account/update-account.command';
import { TEST_IP, TEST_IP_LAN, TEST_IP_PRIVATE } from '../utils/test-builder';

describe('AccountController', () => {
  let controller: AccountController;
  let commandBus: jest.Mocked<CommandBus>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AccountController],
      providers: [{ provide: CommandBus, useValue: commandBus }],
    }).compile();

    controller = module.get<AccountController>(AccountController);
  });

  describe('updateAccount', () => {
    it('should update account with correct command', async () => {
      const accountId = 'ACC-00000001';
      const userId = 'user-123';
      const userIp = TEST_IP;
      const dto = { name: 'My Investment Account' };
      const mockEntity = {
        id: accountId,
        name: dto.name,
        accountNumber: 'ACC-00000001',
        portfolioId: 'ptf-1',
        clientId: 'client-1',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockEntity);

      const request = { user: { id: userId }, ip: userIp };
      const result = await controller.updateAccount(accountId, dto, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateAccountCommand(accountId, userId, dto.name, userId, userIp, {
          bankAccountNumber: undefined,
          bankName: undefined,
          bankCode: undefined,
          beneficiaryName: undefined,
        }),
      );
      expect(result).toBeDefined();
    });

    it('should pass userId as both requester and updater', async () => {
      const accountId = 'ACC-00000002';
      const userId = 'user-456';
      const dto = { name: 'Savings Account' };
      const mockEntity = {
        id: accountId,
        name: dto.name,
        accountNumber: 'ACC-00000002',
        portfolioId: 'ptf-2',
        clientId: 'client-2',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockEntity);

      const request = { user: { id: userId }, ip: TEST_IP_LAN };
      await controller.updateAccount(accountId, dto, request);

      const executedCommand = commandBus.execute.mock
        .calls[0][0] as UpdateAccountCommand;
      expect(executedCommand.userId).toBe(userId);
      expect(executedCommand.updatedBy).toBe(userId);
    });

    it('should capture IP address from request', async () => {
      const accountId = 'ACC-00000003';
      const userIp = TEST_IP_PRIVATE;
      const dto = { name: 'Trading Account' };
      const mockEntity = {
        id: accountId,
        name: dto.name,
        accountNumber: 'ACC-00000003',
        portfolioId: null,
        clientId: 'client-3',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockEntity);

      const request = { user: { id: 'user-789' }, ip: userIp };
      await controller.updateAccount(accountId, dto, request);

      const executedCommand = commandBus.execute.mock
        .calls[0][0] as UpdateAccountCommand;
      expect(executedCommand.updatedIp).toBe(userIp);
    });
  });
});

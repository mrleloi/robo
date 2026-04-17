import { ForbiddenException } from '@nestjs/common';
import { TrController } from '@presentation/http/tr/controllers/tr.controller';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { CreateTrRiskProfileRequestCommand } from '@core/application/tr/commands/create-tr-risk-profile-request/create-tr-risk-profile-request.command';
import { CreateTrStrategyChangeRequestCommand } from '@core/application/tr/commands/create-tr-strategy-change-request/create-tr-strategy-change-request.command';

describe('TrController', () => {
  let controller: TrController;
  let trAccessService: any;
  let commandBus: any;

  const trReq = {
    user: {
      id: 'user-1',
      role: RoleEnum.TradingRepresentative,
      username: 'tr1',
    },
    ip: '127.0.0.1',
  };

  const nonTrReq = {
    user: {
      id: 'user-2',
      role: RoleEnum.User,
      username: 'client1',
    },
    ip: '127.0.0.1',
  };

  beforeEach(() => {
    trAccessService = {
      getManagedAccounts: jest.fn(),
    };
    commandBus = {
      execute: jest.fn(),
    };

    controller = new TrController(trAccessService, commandBus);
  });

  describe('getAccounts', () => {
    it('should return mapped accounts for TR role', async () => {
      const mockAccounts = [
        {
          id: 'acc-1',
          name: 'Account 1',
          userId: 'client-user-1',
          clientName: 'Client One',
          username: 'client1',
          status: 'active',
        },
        {
          id: 'acc-2',
          name: 'Account 2',
          userId: 'client-user-2',
          clientName: null,
          username: 'client2',
          status: 'active',
        },
      ];
      trAccessService.getManagedAccounts.mockResolvedValue(mockAccounts);

      const result = await controller.getAccounts(trReq);

      expect(trAccessService.getManagedAccounts).toHaveBeenCalledWith('user-1');
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        id: 'acc-1',
        name: 'Account 1',
        userId: 'client-user-1',
        clientName: 'Client One',
        username: 'client1',
        status: 'active',
      });
      // When clientName is null, falls back to name
      expect(result.data[1].clientName).toBe('Account 2');
    });

    it('should throw ForbiddenException for non-TR role', async () => {
      await expect(controller.getAccounts(nonTrReq)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('createRiskProfileRequest', () => {
    const dto = {
      targetUserId: 'target-1',
      answers: [{ questionId: 'q-1', answer: 'high' }],
    };

    it('should execute command and return result', async () => {
      const mockResult = {
        requestId: 'req-1',
        submissionId: 'sub-1',
        targetUserId: 'target-1',
        suggestedRiskLevel: 'high',
        riskProfileType: 'AGGRESSIVE',
        status: 'pending_user_confirmation',
      };
      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.createRiskProfileRequest(dto, trReq);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateTrRiskProfileRequestCommand),
      );
      const command = commandBus.execute.mock
        .calls[0][0] as CreateTrRiskProfileRequestCommand;
      expect(command.trUserId).toBe('user-1');
      expect(command.targetUserId).toBe('target-1');
      expect(command.answers).toEqual(dto.answers);
      expect(command.createdBy).toBe('tr1');
      expect(result).toEqual(mockResult);
    });

    it('should throw ForbiddenException for non-TR role', async () => {
      await expect(
        controller.createRiskProfileRequest(dto, nonTrReq),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('createStrategyChangeRequest', () => {
    const dto = {
      targetUserId: 'target-1',
      currentPortfolioId: 'ptf-1',
      newRiskLevel: 'high' as const,
    };

    it('should execute command and return result', async () => {
      const mockResult = {
        requestId: 'req-2',
        targetUserId: 'target-1',
        currentRiskLevel: 'low',
        suggestedRiskLevel: 'high',
        status: 'pending_user_confirmation',
      };
      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.createStrategyChangeRequest(dto, trReq);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateTrStrategyChangeRequestCommand),
      );
      const command = commandBus.execute.mock
        .calls[0][0] as CreateTrStrategyChangeRequestCommand;
      expect(command.trUserId).toBe('user-1');
      expect(command.targetUserId).toBe('target-1');
      expect(command.currentPortfolioId).toBe('ptf-1');
      expect(command.newRiskLevel).toBe('high');
      expect(command.createdBy).toBe('tr1');
      expect(result).toEqual(mockResult);
    });

    it('should throw ForbiddenException for non-TR role', async () => {
      await expect(
        controller.createStrategyChangeRequest(dto, nonTrReq),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});

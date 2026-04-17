import { ForbiddenException } from '@nestjs/common';
import { TrAccessService } from '@core/application/shared/services/tr-access.service';
import { RoleEnum } from '@persistence/entities/enums/role.enum';
import { RepositoryMockFactory } from '../utils/repository-mock-factory';

describe('TrAccessService', () => {
  let service: TrAccessService;
  let agentRepo: any;
  let trCodeAccountRepo: any;
  let trCodeClientRepo: any;
  let clientAccountRepo: any;

  const createQueryBuilderChain = () => ({
    innerJoin: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
    getRawMany: jest.fn(),
  });

  beforeEach(() => {
    agentRepo = RepositoryMockFactory.createMockRepository();
    trCodeAccountRepo = {
      ...RepositoryMockFactory.createMockRepository(),
      createQueryBuilder: jest.fn(),
    };
    trCodeClientRepo = {
      ...RepositoryMockFactory.createMockRepository(),
      createQueryBuilder: jest.fn(),
    };
    clientAccountRepo = RepositoryMockFactory.createMockRepository();

    service = new TrAccessService(
      agentRepo,
      trCodeAccountRepo,
      trCodeClientRepo,
      clientAccountRepo,
    );
  });

  describe('validateTrManagesClient', () => {
    it('should pass when TR manages client', async () => {
      const chain = createQueryBuilderChain();
      chain.getCount.mockResolvedValue(1);
      trCodeClientRepo.createQueryBuilder.mockReturnValue(chain);

      await expect(
        service.validateTrManagesClient('tr-user-1', 'client-user-1'),
      ).resolves.toBeUndefined();

      expect(trCodeClientRepo.createQueryBuilder).toHaveBeenCalledWith('tcc');
      expect(chain.getCount).toHaveBeenCalled();
    });

    it('should throw ForbiddenException when TR does not manage client', async () => {
      const chain = createQueryBuilderChain();
      chain.getCount.mockResolvedValue(0);
      trCodeClientRepo.createQueryBuilder.mockReturnValue(chain);

      await expect(
        service.validateTrManagesClient('tr-user-1', 'client-user-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('resolveUserId', () => {
    it('should return own userId when no queryUserId', async () => {
      const req = { user: { id: 'user-1', role: RoleEnum.User } };

      const result = await service.resolveUserId(req);

      expect(result).toBe('user-1');
    });

    it('should return own userId when queryUserId matches', async () => {
      const req = { user: { id: 'user-1', role: RoleEnum.User } };

      const result = await service.resolveUserId(req, 'user-1');

      expect(result).toBe('user-1');
    });

    it('should validate and return queryUserId for TR role', async () => {
      const req = {
        user: { id: 'tr-user-1', role: RoleEnum.TradingRepresentative },
      };
      const chain = createQueryBuilderChain();
      chain.getCount.mockResolvedValue(1);
      trCodeClientRepo.createQueryBuilder.mockReturnValue(chain);

      const result = await service.resolveUserId(req, 'client-user-1');

      expect(result).toBe('client-user-1');
    });

    it('should throw ForbiddenException for non-TR role with different userId', async () => {
      const req = { user: { id: 'user-1', role: RoleEnum.User } };

      await expect(service.resolveUserId(req, 'other-user')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getManagedAccounts', () => {
    it('should return combined accounts and clients without accounts', async () => {
      const accountChain = createQueryBuilderChain();
      accountChain.getRawMany.mockResolvedValue([
        {
          id: 'acc-1',
          name: 'Account 1',
          status: 'active',
          userId: 'user-1',
          clientName: 'Client One',
          username: 'client1',
        },
      ]);
      trCodeAccountRepo.createQueryBuilder.mockReturnValue(accountChain);

      const clientChain = createQueryBuilderChain();
      clientChain.getRawMany.mockResolvedValue([
        {
          clientId: 'client-1',
          userId: 'user-1',
          clientName: 'Client One',
          status: 'active',
          username: 'client1',
        },
        {
          clientId: 'client-2',
          userId: 'user-2',
          clientName: 'Client Two',
          status: 'active',
          username: 'client2',
        },
      ]);
      trCodeClientRepo.createQueryBuilder.mockReturnValue(clientChain);

      const result = await service.getManagedAccounts('tr-user-1');

      // Should have 1 account + 1 client without account (user-2)
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(
        expect.objectContaining({ id: 'acc-1', userId: 'user-1' }),
      );
      expect(result[1]).toEqual(
        expect.objectContaining({
          id: 'client-2',
          userId: 'user-2',
          clientName: 'Client Two',
        }),
      );
    });
  });
});

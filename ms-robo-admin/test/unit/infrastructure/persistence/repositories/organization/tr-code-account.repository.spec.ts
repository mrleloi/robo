import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TrCodeAccountRelationalRepository } from '@persistence/repositories/organization/tr-code-account.repository';
import { TrCodeAccountEntity } from '@persistence/entities';
import { AccountEntity } from '@persistence/entities/account/account.entity';
import { createMockQueryBuilder, createMockRepository } from '@test/helpers';

describe('TrCodeAccountRelationalRepository', () => {
  let repository: TrCodeAccountRelationalRepository;
  let mockRepo: any;
  let mockAccountRepo: any;
  let mockQueryBuilder: any;

  const mockEntity = {
    id: 'TCA001',
    trCodeId: 'TC001',
    accountId: 'ACC001',
    account: { id: 'ACC001', name: 'Test Account' },
  } as any;

  const mockAccount = {
    id: 'ACC001',
    name: 'Test Account',
  } as any;

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<AccountEntity>();
    mockRepo = createMockRepository<TrCodeAccountEntity>();
    mockAccountRepo = createMockRepository<AccountEntity>(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrCodeAccountRelationalRepository,
        {
          provide: getRepositoryToken(TrCodeAccountEntity),
          useValue: mockRepo,
        },
        {
          provide: getRepositoryToken(AccountEntity),
          useValue: mockAccountRepo,
        },
      ],
    }).compile();

    repository = module.get(TrCodeAccountRelationalRepository);
  });

  describe('findByTrCodeId', () => {
    it('should return entities with account relation', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);

      const result = await repository.findByTrCodeId('TC001');

      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { trCodeId: 'TC001' },
        relations: ['account'],
      });
    });

    it('should return empty array when none found', async () => {
      mockRepo.find.mockResolvedValue([]);

      const result = await repository.findByTrCodeId('NONE');

      expect(result).toEqual([]);
    });
  });

  describe('findByAccountId', () => {
    it('should return entities with trCode relation', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);

      const result = await repository.findByAccountId('ACC001');

      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { accountId: 'ACC001' },
        relations: ['trCode'],
      });
    });
  });

  describe('findAccountsByAgentId', () => {
    it('should return accounts for an agent using query builder', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockAccount]);

      const result = await repository.findAccountsByAgentId('AGENT001');

      expect(result).toEqual([mockAccount]);
      expect(mockAccountRepo.createQueryBuilder).toHaveBeenCalledWith(
        'account',
      );
      expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith(
        'tr_code_accounts',
        'tca',
        'tca.account_id = account.id',
      );
      expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith(
        'tr_codes',
        'tc',
        'tc.id = tca.tr_code_id',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'tc.agent_id = :agentId',
        {
          agentId: 'AGENT001',
        },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'account.name',
        'ASC',
      );
    });

    it('should return empty array when no accounts found', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await repository.findAccountsByAgentId('AGENT_NONE');

      expect(result).toEqual([]);
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      const data = { trCodeId: 'TC001', accountId: 'ACC001' };
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);

      const result = await repository.create(data);

      expect(result).toEqual(mockEntity);
      expect(mockRepo.create).toHaveBeenCalledWith(data);
      expect(mockRepo.save).toHaveBeenCalledWith(mockEntity);
    });
  });

  describe('delete', () => {
    it('should delete by id', async () => {
      mockRepo.delete.mockResolvedValue(undefined);

      await repository.delete('TCA001');

      expect(mockRepo.delete).toHaveBeenCalledWith('TCA001');
    });
  });

  describe('deleteByTrCodeAndAccount', () => {
    it('should delete by trCodeId and accountId', async () => {
      mockRepo.delete.mockResolvedValue(undefined);

      await repository.deleteByTrCodeAndAccount('TC001', 'ACC001');

      expect(mockRepo.delete).toHaveBeenCalledWith({
        trCodeId: 'TC001',
        accountId: 'ACC001',
      });
    });
  });
});

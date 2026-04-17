import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountMovementRelationalRepository } from '@persistence/repositories/holdings/account-movement.repository';
import { AccountMovementEntity, OrderStatus } from '@persistence/entities';
import { createMockQueryBuilder, createMockRepository } from '@test/helpers';

describe('AccountMovementRelationalRepository', () => {
  let repository: AccountMovementRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity: Partial<AccountMovementEntity> = {
    id: 'MOV001',
    accountId: 'ACC001',
    instrumentId: 'INST001',
    transRefCode: 'TRF001',
    transStatus: OrderStatus.NEW,
    lastBizDate: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<AccountMovementEntity>();
    mockRepo = createMockRepository<AccountMovementEntity>(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountMovementRelationalRepository,
        {
          provide: getRepositoryToken(AccountMovementEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(AccountMovementRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with relations', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('MOV001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'MOV001' },
        relations: ['account', 'instrument', 'agent'],
      });
    });
  });

  describe('findByTransRefCode', () => {
    it('should return entity by transaction ref code', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByTransRefCode('TRF001');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findByAccount', () => {
    it('should return movements for an account', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAccount('ACC001');
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findByAccountWithFilters', () => {
    it('should return paginated results with defaults', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);

      const result = await repository.findByAccountWithFilters({});

      expect(result).toEqual({
        data: [mockEntity],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });
    });

    it('should apply accountIds filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await repository.findByAccountWithFilters({
        accountIds: ['ACC001', 'ACC002'],
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'movement.accountId IN (:...accountIds)',
        { accountIds: ['ACC001', 'ACC002'] },
      );
    });

    it('should apply single accountId filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await repository.findByAccountWithFilters({ accountId: 'ACC001' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'movement.accountId = :accountId',
        { accountId: 'ACC001' },
      );
    });

    it('should apply array transStatus filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await repository.findByAccountWithFilters({
        transStatus: [OrderStatus.NEW, OrderStatus.PENDING],
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'movement.transStatus IN (:...statuses)',
        { statuses: [OrderStatus.NEW, OrderStatus.PENDING] },
      );
    });

    it('should apply custom pagination', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(50);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await repository.findByAccountWithFilters(
        {},
        { page: 3, limit: 10, sortBy: 'transRefCode', sortOrder: 'ASC' },
      );

      expect(result.page).toBe(3);
      expect(result.limit).toBe(10);
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });
  });

  describe('findOpenOrders', () => {
    it('should return open orders for an account', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findOpenOrders('ACC001');
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findByAccountAndInstrument', () => {
    it('should return movements for account and instrument', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      const result = await repository.findByAccountAndInstrument(
        'ACC001',
        'INST001',
      );
      expect(result).toEqual([mockEntity]);
    });

    it('should apply array status filter', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findByAccountAndInstrument('ACC001', 'INST001', [
        OrderStatus.NEW,
        OrderStatus.PENDING,
      ]);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'movement.transStatus IN (:...statuses)',
        { statuses: [OrderStatus.NEW, OrderStatus.PENDING] },
      );
    });

    it('should apply single status filter', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findByAccountAndInstrument(
        'ACC001',
        'INST001',
        OrderStatus.NEW,
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'movement.transStatus = :status',
        { status: OrderStatus.NEW },
      );
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ accountId: 'ACC001' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, transStatus: OrderStatus.FILLED };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('MOV001', {
        transStatus: OrderStatus.FILLED,
      });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'AccountMovement X not found after update',
      );
    });
  });

  describe('updateStatus', () => {
    it('should update status with audit fields', async () => {
      const updated = { ...mockEntity, transStatus: OrderStatus.FILLED };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);

      const result = await repository.updateStatus(
        'MOV001',
        OrderStatus.FILLED,
        'admin',
        '127.0.0.1',
      );

      expect(result).toEqual(updated);
      expect(mockRepo.update).toHaveBeenCalledWith('MOV001', {
        transStatus: OrderStatus.FILLED,
        updatedBy: 'admin',
        updatedIp: '127.0.0.1',
      });
    });

    it('should update status without IP', async () => {
      const updated = { ...mockEntity, transStatus: OrderStatus.CANCELLED };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);

      await repository.updateStatus('MOV001', OrderStatus.CANCELLED, 'admin');

      expect(mockRepo.update).toHaveBeenCalledWith('MOV001', {
        transStatus: OrderStatus.CANCELLED,
        updatedBy: 'admin',
      });
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountMovementRelationalRepository } from '@persistence/repositories/holdings/account-movement.repository';
import { AccountMovementEntity, OrderStatus } from '@persistence/entities';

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
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getOne: jest.fn(),
      getCount: jest.fn(),
    };

    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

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
    });
  });

  describe('findByTransRefCode', () => {
    it('should return entity by transaction ref code', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByTransRefCode('TRF001')).toEqual(mockEntity);
    });
  });

  describe('findByAccount', () => {
    it('should return movements for an account', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findByAccount('ACC001')).toEqual([mockEntity]);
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
  });

  describe('findByStatus', () => {
    it('should return movements by single status', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByStatus(OrderStatus.NEW);
      expect(result).toEqual([mockEntity]);
    });

    it('should return movements by array of statuses', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByStatus([
        OrderStatus.NEW,
        OrderStatus.PENDING,
      ]);
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findOpenOrders', () => {
    it('should return open orders for an account', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findOpenOrders('ACC001')).toEqual([mockEntity]);
    });
  });

  describe('findByAccountAndInstrument', () => {
    it('should return movements for account and instrument', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      expect(
        await repository.findByAccountAndInstrument('ACC001', 'INST001'),
      ).toEqual([mockEntity]);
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
      expect(await repository.create({ accountId: 'ACC001' })).toEqual(
        mockEntity,
      );
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, transStatus: OrderStatus.FILLED };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      expect(
        await repository.update('MOV001', { transStatus: OrderStatus.FILLED }),
      ).toEqual(updated);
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
      await repository.updateStatus(
        'MOV001',
        OrderStatus.FILLED,
        'admin',
        '127.0.0.1',
      );
      expect(mockRepo.update).toHaveBeenCalledWith('MOV001', {
        transStatus: OrderStatus.FILLED,
        updatedBy: 'admin',
        updatedIp: '127.0.0.1',
      });
    });
  });
});

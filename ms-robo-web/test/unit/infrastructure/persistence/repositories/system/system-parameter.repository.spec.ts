import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SystemParameterRelationalRepository } from '@persistence/repositories/system/system-parameter.repository';
import { SystemParameterEntity } from '@persistence/entities';

describe('SystemParameterRelationalRepository', () => {
  let repository: SystemParameterRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity = {
    id: 'SP001',
    type: 'GENERAL',
    code: 'BASE_CURRENCY',
    value: 'SGD',
    edFlag: true,
    companyId: 'COMP001',
    branchId: 'BRN001',
  } as any;

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    };

    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemParameterRelationalRepository,
        {
          provide: getRepositoryToken(SystemParameterEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(SystemParameterRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);

      const result = await repository.findById('SP001');

      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({ where: { id: 'SP001' } });
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      const result = await repository.findById('NOTEXIST');

      expect(result).toBeNull();
    });
  });

  describe('findByTypeAndCode', () => {
    it('should return entity with type and code', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);

      const result = await repository.findByTypeAndCode(
        'GENERAL',
        'BASE_CURRENCY',
      );

      expect(result).toEqual(mockEntity);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'param.type = :type',
        { type: 'GENERAL' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'param.code = :code',
        { code: 'BASE_CURRENCY' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'param.edFlag = true',
      );
    });

    it('should apply companyId filter when provided', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);

      await repository.findByTypeAndCode('GENERAL', 'BASE_CURRENCY', 'COMP001');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'param.companyId = :companyId',
        { companyId: 'COMP001' },
      );
    });

    it('should apply branchId filter when provided', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);

      await repository.findByTypeAndCode(
        'GENERAL',
        'BASE_CURRENCY',
        undefined,
        'BRN001',
      );

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'param.branchId = :branchId',
        { branchId: 'BRN001' },
      );
    });

    it('should return null when not found', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(null);

      const result = await repository.findByTypeAndCode('GENERAL', 'MISSING');

      expect(result).toBeNull();
    });
  });

  describe('findByType', () => {
    it('should return entities by type', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);

      const result = await repository.findByType('GENERAL');

      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { type: 'GENERAL' },
        order: { code: 'ASC' },
      });
    });
  });

  describe('getValue', () => {
    it('should return the value when parameter exists', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);

      const result = await repository.getValue('GENERAL', 'BASE_CURRENCY');

      expect(result).toBe('SGD');
    });

    it('should return null when parameter does not exist', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(null);

      const result = await repository.getValue('GENERAL', 'MISSING');

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all parameters', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);

      const result = await repository.findAll();

      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: {},
        order: { type: 'ASC', code: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      const data = { type: 'GENERAL', code: 'NEW', value: 'val' };
      mockRepo.create.mockReturnValue({ ...data, id: 'SP002' });
      mockRepo.save.mockResolvedValue({ ...data, id: 'SP002' });

      const result = await repository.create(data);

      expect(result).toEqual({ ...data, id: 'SP002' });
      expect(mockRepo.create).toHaveBeenCalledWith(data);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, value: 'USD' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);

      const result = await repository.update('SP001', { value: 'USD' });

      expect(result).toEqual(updated);
      expect(mockRepo.update).toHaveBeenCalledWith('SP001', { value: 'USD' });
    });

    it('should throw when entity not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);

      await expect(
        repository.update('NOTEXIST', { value: 'USD' }),
      ).rejects.toThrow('SystemParameter NOTEXIST not found after update');
    });
  });

  describe('delete', () => {
    it('should delete entity', async () => {
      mockRepo.delete.mockResolvedValue(undefined);

      await repository.delete('SP001');

      expect(mockRepo.delete).toHaveBeenCalledWith('SP001');
    });
  });
});

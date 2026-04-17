import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FieldPropertyRelationalRepository } from '@persistence/repositories/system/field-property.repository';
import { FieldPropertyEntity } from '@persistence/entities';

describe('FieldPropertyRelationalRepository', () => {
  let repository: FieldPropertyRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<FieldPropertyEntity> = {
    id: 'FP001',
    type: 'GENDER',
    value: 'Male',
    sequence: 1,
    isDefault: false,
  };

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      softDelete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FieldPropertyRelationalRepository,
        {
          provide: getRepositoryToken(FieldPropertyEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(FieldPropertyRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('FP001');
      expect(result).toEqual(mockEntity);
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findById('NOTEXIST');
      expect(result).toBeNull();
    });
  });

  describe('findByType', () => {
    it('should return entities by type', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByType('GENDER');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { type: 'GENDER' },
        order: { sequence: 'ASC', value: 'ASC' },
      });
    });
  });

  describe('findByTypeAndValue', () => {
    it('should return entity by type and value', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByTypeAndValue('GENDER', 'Male');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { type: 'GENDER', value: 'Male' },
      });
    });
  });

  describe('findDefault', () => {
    it('should return the default entity for type', async () => {
      const defaultEntity = { ...mockEntity, isDefault: true };
      mockRepo.findOne.mockResolvedValue(defaultEntity);
      const result = await repository.findDefault('GENDER');
      expect(result).toEqual(defaultEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { type: 'GENDER', isDefault: true },
      });
    });

    it('should return null when no default exists', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findDefault('GENDER');
      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all entities', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: {},
        order: { type: 'ASC', sequence: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      const data = { type: 'STATUS', value: 'Active' };
      mockRepo.create.mockReturnValue({ ...data, id: 'FP002' });
      mockRepo.save.mockResolvedValue({ ...data, id: 'FP002' });
      const result = await repository.create(data);
      expect(result).toEqual({ ...data, id: 'FP002' });
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, value: 'Female' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('FP001', { value: 'Female' });
      expect(result).toEqual(updated);
    });

    it('should throw when entity not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(
        repository.update('NOTEXIST', { value: 'X' }),
      ).rejects.toThrow('FieldProperty NOTEXIST not found after update');
    });
  });

  describe('delete', () => {
    it('should delete entity', async () => {
      await repository.delete('FP001');
      expect(mockRepo.delete).toHaveBeenCalledWith('FP001');
    });
  });

  describe('softDelete', () => {
    it('should soft delete entity', async () => {
      await repository.softDelete('FP001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('FP001');
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CompanyRelationalRepository } from '@persistence/repositories/organization/company.repository';
import { CompanyEntity } from '@persistence/entities';

describe('CompanyRelationalRepository', () => {
  let repository: CompanyRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<CompanyEntity> = {
    id: 'COMP001',
    name: 'Test Company',
  };

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyRelationalRepository,
        {
          provide: getRepositoryToken(CompanyEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(CompanyRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('COMP001');
      expect(result).toEqual(mockEntity);
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findById('NOTEXIST');
      expect(result).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByName('Test Company');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findAll', () => {
    it('should return all companies ordered by name', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: {},
        order: { name: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ name: 'Test Company' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('COMP001', { name: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should throw when entity not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', { name: 'Y' })).rejects.toThrow(
        'Company X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete entity', async () => {
      await repository.softDelete('COMP001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('COMP001');
    });
  });
});

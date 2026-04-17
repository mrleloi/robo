import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BranchRelationalRepository } from '@persistence/repositories/organization/branch.repository';
import { BranchEntity } from '@persistence/entities';

describe('BranchRelationalRepository', () => {
  let repository: BranchRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<BranchEntity> = {
    id: 'BRN001',
    name: 'Main Branch',
    companyId: 'COMP001',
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
        BranchRelationalRepository,
        {
          provide: getRepositoryToken(BranchEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(BranchRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with company relation', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('BRN001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'BRN001' },
        relations: ['company'],
      });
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
      const result = await repository.findByName('Main Branch');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findByCompany', () => {
    it('should return branches for a company', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByCompany('COMP001');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { companyId: 'COMP001' },
        order: { name: 'ASC' },
      });
    });
  });

  describe('findAll', () => {
    it('should return all branches with company relation', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: {},
        relations: ['company'],
        order: { name: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({
        name: 'Main Branch',
        companyId: 'COMP001',
      });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('BRN001', { name: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', { name: 'Y' })).rejects.toThrow(
        'Branch X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete entity', async () => {
      await repository.softDelete('BRN001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('BRN001');
    });
  });
});

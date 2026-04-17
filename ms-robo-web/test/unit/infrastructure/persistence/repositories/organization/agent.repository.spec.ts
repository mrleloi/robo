import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AgentRelationalRepository } from '@persistence/repositories/organization/agent.repository';
import { AgentEntity } from '@persistence/entities';

describe('AgentRelationalRepository', () => {
  let repository: AgentRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<AgentEntity> = {
    id: 'AGT001',
    name: 'Test Agent',
    branchId: 'BRN001',
    userId: 'USR001',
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
        AgentRelationalRepository,
        {
          provide: getRepositoryToken(AgentEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(AgentRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with branch relation', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('AGT001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'AGT001' },
        relations: ['branch'],
      });
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByName('Test Agent');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findByBranch', () => {
    it('should return agents for a branch', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByBranch('BRN001');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { branchId: 'BRN001' },
        order: { name: 'ASC' },
      });
    });
  });

  describe('findByUser', () => {
    it('should return agent by userId', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByUser('USR001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { userId: 'USR001' },
      });
    });
  });

  describe('findAll', () => {
    it('should return all agents with branch relation', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: {},
        relations: ['branch'],
        order: { name: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ name: 'Test Agent' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('AGT001', { name: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Agent X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete entity', async () => {
      await repository.softDelete('AGT001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('AGT001');
    });
  });
});

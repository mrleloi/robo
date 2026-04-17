import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TrCodeRelationalRepository } from '@persistence/repositories/organization/tr-code.repository';
import { TrCodeEntity } from '@persistence/entities';
import { createMockRepository } from '@test/helpers';

describe('TrCodeRelationalRepository', () => {
  let repository: TrCodeRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<TrCodeEntity> = {
    id: 'TC001',
    code: 'TR001',
    agentId: 'AGT001',
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<TrCodeEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrCodeRelationalRepository,
        {
          provide: getRepositoryToken(TrCodeEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(TrCodeRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with agent relation', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('TC001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'TC001' },
        relations: ['agent'],
      });
    });
  });

  describe('findByAgentId', () => {
    it('should return tr codes for an agent', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAgentId('AGT001');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { agentId: 'AGT001' },
        relations: ['trCodeAccounts'],
        order: { code: 'ASC' },
      });
    });
  });

  describe('findByCode', () => {
    it('should return entity by code', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByCode('TR001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { code: 'TR001' },
        relations: ['agent'],
      });
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ code: 'TR001' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, code: 'TR002' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('TC001', { code: 'TR002' });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'TrCode X not found after update',
      );
    });
  });

  describe('delete', () => {
    it('should delete entity', async () => {
      await repository.delete('TC001');
      expect(mockRepo.delete).toHaveBeenCalledWith('TC001');
    });
  });
});

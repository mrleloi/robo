import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientAccountRelationalRepository } from '@persistence/repositories/account/client-account.repository';
import { ClientAccountEntity } from '@persistence/entities';

describe('ClientAccountRelationalRepository', () => {
  let repository: ClientAccountRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<ClientAccountEntity> = {
    id: 'CA001',
    clientId: 'CLT001',
    accountId: 'ACC001',
    priority: 1,
  };

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientAccountRelationalRepository,
        {
          provide: getRepositoryToken(ClientAccountEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(ClientAccountRelationalRepository);
  });

  describe('findByClientAndAccount', () => {
    it('should return entity by client and account', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(
        await repository.findByClientAndAccount('CLT001', 'ACC001'),
      ).toEqual(mockEntity);
    });
  });

  describe('findByClient', () => {
    it('should return entities with account relation', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByClient('CLT001');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { clientId: 'CLT001' },
        relations: ['account'],
        order: { priority: 'ASC' },
      });
    });
  });

  describe('findByAccount', () => {
    it('should return entities with client relation', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAccount('ACC001');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { accountId: 'ACC001' },
        relations: ['client'],
        order: { priority: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create and save', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      expect(await repository.create({ clientId: 'CLT001' })).toEqual(
        mockEntity,
      );
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, priority: 2 };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      expect(await repository.update('CA001', { priority: 2 })).toEqual(
        updated,
      );
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'ClientAccount X not found after update',
      );
    });
  });

  describe('delete', () => {
    it('should delete entity', async () => {
      await repository.delete('CA001');
      expect(mockRepo.delete).toHaveBeenCalledWith('CA001');
    });
  });
});

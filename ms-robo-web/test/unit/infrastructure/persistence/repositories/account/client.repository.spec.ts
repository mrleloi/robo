import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientRelationalRepository } from '@persistence/repositories/account/client.repository';
import { ClientEntity } from '@persistence/entities';

describe('ClientRelationalRepository', () => {
  let repository: ClientRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<ClientEntity> = {
    id: 'CLT001',
    name: 'Test Client',
    nric: 'S1234567A',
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
        ClientRelationalRepository,
        { provide: getRepositoryToken(ClientEntity), useValue: mockRepo },
      ],
    }).compile();

    repository = module.get(ClientRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findById('CLT001')).toEqual(mockEntity);
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByName('Test Client')).toEqual(mockEntity);
    });
  });

  describe('findByNric', () => {
    it('should return entity by NRIC', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByNric('S1234567A')).toEqual(mockEntity);
    });
  });

  describe('findByUser', () => {
    it('should return client by userId', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByUser('USR001')).toEqual(mockEntity);
    });
  });

  describe('findAll', () => {
    it('should return all clients', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findAll()).toEqual([mockEntity]);
    });

    it('should apply skip and take', async () => {
      mockRepo.find.mockResolvedValue([]);
      await repository.findAll({ skip: 5, take: 10 });
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 5, take: 10 }),
      );
    });
  });

  describe('create', () => {
    it('should create and save', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      expect(await repository.create({ name: 'Test' })).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      expect(await repository.update('CLT001', { name: 'Updated' })).toEqual(
        updated,
      );
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Client X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete', async () => {
      await repository.softDelete('CLT001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('CLT001');
    });
  });
});

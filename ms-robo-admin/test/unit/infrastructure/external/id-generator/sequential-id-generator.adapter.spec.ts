import { SequentialIdGeneratorAdapter } from '@infrastructure/external/id-generator/sequential-id-generator.adapter';
import { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { ProfileNumberEntity } from '@persistence/entities/system/profile-number.entity';

describe('SequentialIdGeneratorAdapter', () => {
  let adapter: SequentialIdGeneratorAdapter;
  let dataSource: jest.Mocked<DataSource>;
  let entityManager: jest.Mocked<EntityManager>;
  let queryBuilder: jest.Mocked<SelectQueryBuilder<ProfileNumberEntity>>;

  const existingProfileNumber = {
    type: 'User',
    code: 'USR',
    prefix: 'USR',
    lastNumber: 5,
    length: 8,
    description: 'Auto-numbering sequence for User',
  };

  beforeEach(() => {
    queryBuilder = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    } as unknown as jest.Mocked<SelectQueryBuilder<ProfileNumberEntity>>;

    entityManager = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
      update: jest.fn().mockResolvedValue(undefined),
      create: jest.fn().mockImplementation((_, data) => data),
      save: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<EntityManager>;

    dataSource = {
      transaction: jest
        .fn()
        .mockImplementation((callback) => callback(entityManager)),
    } as unknown as jest.Mocked<DataSource>;

    adapter = new SequentialIdGeneratorAdapter(dataSource);
  });

  describe('generate', () => {
    it('should generate ID with correct format when profile exists', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      const result = await adapter.generate('User');

      // Assert
      expect(result).toBe('USR-00000006'); // lastNumber (5) + 1 = 6
    });

    it('should increment the lastNumber in database', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      await adapter.generate('User');

      // Assert
      expect(entityManager.update).toHaveBeenCalledWith(
        ProfileNumberEntity,
        { type: 'User', code: 'USR' },
        expect.objectContaining({
          lastNumber: 6,
        }),
      );
    });

    it('should initialize sequence when profile does not exist', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(null);

      // Act
      const result = await adapter.generate('User');

      // Assert
      expect(result).toBe('USR-00000001'); // First ID in sequence
      expect(entityManager.create).toHaveBeenCalled();
      expect(entityManager.save).toHaveBeenCalled();
    });

    it('should create new profile with correct data', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(null);

      // Act
      await adapter.generate('User');

      // Assert
      expect(entityManager.create).toHaveBeenCalledWith(
        ProfileNumberEntity,
        expect.objectContaining({
          type: 'User',
          code: 'USR',
          prefix: 'USR',
          lastNumber: 1,
          length: 8,
        }),
      );
    });

    it('should use pessimistic write lock for concurrency', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      await adapter.generate('User');

      // Assert
      expect(queryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    });

    it('should throw error for unknown entity type', async () => {
      // Act & Assert
      await expect(adapter.generate('UnknownType')).rejects.toThrow(
        'Unknown entity type: UnknownType',
      );
    });

    it('should generate different prefixes for different entity types', async () => {
      // Arrange
      const accountProfile = {
        ...existingProfileNumber,
        type: 'Account',
        code: 'ACC',
        lastNumber: 10,
      };
      queryBuilder.getOne.mockResolvedValue(accountProfile as any);

      // Act
      const result = await adapter.generate('Account');

      // Assert
      expect(result).toBe('ACC-00000011');
    });

    it('should pad number to 8 digits', async () => {
      // Arrange
      const profileWith100 = { ...existingProfileNumber, lastNumber: 99 };
      queryBuilder.getOne.mockResolvedValue(profileWith100 as any);

      // Act
      const result = await adapter.generate('User');

      // Assert
      expect(result).toBe('USR-00000100');
    });
  });

  describe('generateBatch', () => {
    it('should return empty array for count <= 0', async () => {
      // Act
      const result = await adapter.generateBatch('User', 0);

      // Assert
      expect(result).toEqual([]);
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('should return empty array for negative count', async () => {
      // Act
      const result = await adapter.generateBatch('User', -5);

      // Assert
      expect(result).toEqual([]);
    });

    it('should generate batch of IDs when profile exists', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      const result = await adapter.generateBatch('User', 3);

      // Assert
      expect(result).toEqual(['USR-00000006', 'USR-00000007', 'USR-00000008']);
    });

    it('should update lastNumber by count in database', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      await adapter.generateBatch('User', 3);

      // Assert
      expect(entityManager.update).toHaveBeenCalledWith(
        ProfileNumberEntity,
        { type: 'User', code: 'USR' },
        expect.objectContaining({
          lastNumber: 8, // 5 + 3
        }),
      );
    });

    it('should initialize sequence and generate batch when profile does not exist', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(null);

      // Act
      const result = await adapter.generateBatch('User', 3);

      // Assert
      expect(result).toEqual(['USR-00000001', 'USR-00000002', 'USR-00000003']);
      expect(entityManager.create).toHaveBeenCalledWith(
        ProfileNumberEntity,
        expect.objectContaining({
          lastNumber: 3, // count
        }),
      );
    });

    it('should use pessimistic write lock for concurrency', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      await adapter.generateBatch('User', 2);

      // Assert
      expect(queryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    });

    it('should throw error for unknown entity type', async () => {
      // Act & Assert
      await expect(adapter.generateBatch('UnknownType', 2)).rejects.toThrow(
        'Unknown entity type: UnknownType',
      );
    });

    it('should generate single ID for count of 1', async () => {
      // Arrange
      queryBuilder.getOne.mockResolvedValue(existingProfileNumber as any);

      // Act
      const result = await adapter.generateBatch('User', 1);

      // Assert
      expect(result).toEqual(['USR-00000006']);
    });

    it('should handle large batch sizes', async () => {
      // Arrange
      const profileNumber = { ...existingProfileNumber, lastNumber: 0 };
      queryBuilder.getOne.mockResolvedValue(profileNumber as any);

      // Act
      const result = await adapter.generateBatch('User', 100);

      // Assert
      expect(result).toHaveLength(100);
      expect(result[0]).toBe('USR-00000001');
      expect(result[99]).toBe('USR-00000100');
    });
  });
});

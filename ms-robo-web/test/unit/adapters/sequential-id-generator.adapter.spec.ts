import { SequentialIdGeneratorAdapter } from '@infrastructure/external/id-generator/sequential-id-generator.adapter';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';

describe('SequentialIdGeneratorAdapter', () => {
  let adapter: SequentialIdGeneratorAdapter;
  let mockDataSource: jest.Mocked<DataSource>;
  let mockManager: jest.Mocked<EntityManager>;
  let mockQueryBuilder: jest.Mocked<SelectQueryBuilder<any>>;

  beforeEach(() => {
    mockQueryBuilder = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    } as any;

    mockManager = {
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
      update: jest.fn().mockResolvedValue(undefined),
      create: jest.fn().mockImplementation((entity, data) => data),
      save: jest.fn().mockImplementation((data) => Promise.resolve(data)),
    } as any;

    mockDataSource = {
      transaction: jest.fn().mockImplementation(async (callback) => {
        return callback(mockManager);
      }),
    } as any;

    adapter = new SequentialIdGeneratorAdapter(mockDataSource);
  });

  describe('generate', () => {
    it('should generate ID with correct prefix for User entity', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.USER,
        code: 'USR',
        lastNumber: 5,
      });

      const result = await adapter.generate(EntityTypes.USER);

      expect(result).toBe('USR-00000006');
      expect(mockManager.update).toHaveBeenCalled();
    });

    it('should generate ID with correct prefix for Account entity', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.ACCOUNT,
        code: 'ACC',
        lastNumber: 100,
      });

      const result = await adapter.generate(EntityTypes.ACCOUNT);

      expect(result).toBe('ACC-00000101');
    });

    it('should initialize sequence when it does not exist', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(null);

      const result = await adapter.generate(EntityTypes.CLIENT);

      expect(result).toBe('CLI-00000001');
      expect(mockManager.create).toHaveBeenCalled();
      expect(mockManager.save).toHaveBeenCalled();
    });

    it('should pad number to 8 digits', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.INSTRUMENT,
        code: 'INS',
        lastNumber: 1,
      });

      const result = await adapter.generate(EntityTypes.INSTRUMENT);

      expect(result).toBe('INS-00000002');
    });

    it('should throw error for unknown entity type', async () => {
      await expect(adapter.generate('UnknownType')).rejects.toThrow(
        'Unknown entity type: UnknownType',
      );
    });

    it('should use pessimistic lock for concurrent safety', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.USER,
        code: 'USR',
        lastNumber: 1,
      });

      await adapter.generate(EntityTypes.USER);

      expect(mockQueryBuilder.setLock).toHaveBeenCalledWith(
        'pessimistic_write',
      );
    });
  });

  describe('generateBatch', () => {
    it('should return empty array for count 0', async () => {
      const result = await adapter.generateBatch(EntityTypes.USER, 0);

      expect(result).toEqual([]);
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should return empty array for negative count', async () => {
      const result = await adapter.generateBatch(EntityTypes.USER, -5);

      expect(result).toEqual([]);
    });

    it('should generate batch of IDs', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.USER,
        code: 'USR',
        lastNumber: 10,
      });

      const result = await adapter.generateBatch(EntityTypes.USER, 3);

      expect(result).toHaveLength(3);
      expect(result).toEqual(['USR-00000011', 'USR-00000012', 'USR-00000013']);
    });

    it('should initialize sequence when generating batch from new type', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(null);

      const result = await adapter.generateBatch(EntityTypes.PORTFOLIO, 2);

      expect(result).toHaveLength(2);
      expect(result).toEqual(['PTF-00000001', 'PTF-00000002']);
      expect(mockManager.create).toHaveBeenCalled();
      expect(mockManager.save).toHaveBeenCalled();
    });

    it('should update lastNumber correctly for batch', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.ACCOUNT,
        code: 'ACC',
        lastNumber: 50,
      });

      await adapter.generateBatch(EntityTypes.ACCOUNT, 5);

      expect(mockManager.update).toHaveBeenCalledWith(
        expect.anything(),
        { type: EntityTypes.ACCOUNT, code: 'ACC' },
        expect.objectContaining({ lastNumber: 55 }),
      );
    });

    it('should throw error for unknown entity type in batch', async () => {
      await expect(adapter.generateBatch('InvalidType', 5)).rejects.toThrow(
        'Unknown entity type: InvalidType',
      );
    });

    it('should generate single ID batch correctly', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        type: EntityTypes.QUESTION,
        code: 'QST',
        lastNumber: 99,
      });

      const result = await adapter.generateBatch(EntityTypes.QUESTION, 1);

      expect(result).toHaveLength(1);
      expect(result[0]).toBe('QST-00000100');
    });
  });

  describe('entity type prefix mapping', () => {
    const testCases = [
      { type: EntityTypes.USER, prefix: 'USR' },
      { type: EntityTypes.SESSION, prefix: 'SES' },
      { type: EntityTypes.ROLE, prefix: 'ROLE' },
      { type: EntityTypes.ACCOUNT, prefix: 'ACC' },
      { type: EntityTypes.CLIENT, prefix: 'CLI' },
      { type: EntityTypes.PORTFOLIO, prefix: 'PTF' },
      { type: EntityTypes.INSTRUMENT, prefix: 'INS' },
      { type: EntityTypes.QUESTION, prefix: 'QST' },
    ];

    testCases.forEach(({ type, prefix }) => {
      it(`should use prefix ${prefix} for entity type ${type}`, async () => {
        mockQueryBuilder.getOne.mockResolvedValue({
          type,
          code: prefix,
          lastNumber: 0,
        });

        const result = await adapter.generate(type);

        expect(result).toMatch(new RegExp(`^${prefix}-\\d{8}$`));
      });
    });
  });
});

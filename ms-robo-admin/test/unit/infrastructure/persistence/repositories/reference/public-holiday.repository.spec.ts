import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PublicHolidayRelationalRepository } from '@persistence/repositories/reference/public-holiday.repository';
import { PublicHolidayEntity } from '@persistence/entities';
import { createMockRepository } from '@test/helpers';

describe('PublicHolidayRelationalRepository', () => {
  let repository: PublicHolidayRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<PublicHolidayEntity> = {
    id: 'PH001',
    year: 2024,
    date: new Date('2024-01-01'),
    countryCode: 'SG',
    name: "New Year's Day",
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<PublicHolidayEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicHolidayRelationalRepository,
        {
          provide: getRepositoryToken(PublicHolidayEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(PublicHolidayRelationalRepository);
  });

  describe('findByYear', () => {
    it('should return holidays for year', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByYear(2024);
      expect(result).toEqual([mockEntity]);
    });

    it('should apply countryCode filter when provided', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      await repository.findByYear(2024, 'SG');
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ year: 2024, countryCode: 'SG' }),
        }),
      );
    });
  });

  describe('findByDateRange', () => {
    it('should return holidays within date range', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const start = new Date('2024-01-01');
      const end = new Date('2024-12-31');
      const result = await repository.findByDateRange(start, end);
      expect(result).toEqual([mockEntity]);
    });

    it('should apply countryCode filter', async () => {
      mockRepo.find.mockResolvedValue([]);
      await repository.findByDateRange(new Date(), new Date(), 'SG');
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ countryCode: 'SG' }),
        }),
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

  describe('bulkCreate', () => {
    it('should create and save multiple', async () => {
      const data = [{ name: 'H1' }, { name: 'H2' }];
      mockRepo.create.mockReturnValue(data);
      mockRepo.save.mockResolvedValue(data);
      expect(await repository.bulkCreate(data)).toEqual(data);
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QuestionRelationalRepository } from '@persistence/repositories/questionnaire/question.repository';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';

describe('QuestionRelationalRepository', () => {
  let repository: QuestionRelationalRepository;
  let mockRepo: any;
  let mockIdGenerator: any;

  const mockEntity: Partial<QuestionEntity> = {
    id: 'Q001',
    name: 'Risk Tolerance',
    page: 'risk',
    sequence: 1,
    companyId: 'COMP001',
  };

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      count: jest.fn(),
      softDelete: jest.fn(),
    };

    mockIdGenerator = {
      generate: jest.fn().mockResolvedValue('QGEN001'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionRelationalRepository,
        { provide: getRepositoryToken(QuestionEntity), useValue: mockRepo },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(QuestionRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findById('Q001')).toEqual(mockEntity);
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByName('Risk Tolerance')).toEqual(mockEntity);
    });
  });

  describe('findByCompanyAndPage', () => {
    it('should return questions for company and page', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByCompanyAndPage('COMP001', 'risk');
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { companyId: 'COMP001', page: 'risk' },
        order: { sequence: 'ASC' },
      });
    });
  });

  describe('findByPage', () => {
    it('should return questions for a page', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findByPage('risk')).toEqual([mockEntity]);
    });
  });

  describe('findMainQuestions', () => {
    it('should return main questions without page filter', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findMainQuestions();
      expect(result).toEqual([mockEntity]);
    });

    it('should return main questions with page filter', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      await repository.findMainQuestions('risk');
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ page: 'risk' }),
        }),
      );
    });
  });

  describe('findWithChildren', () => {
    it('should return question with children relation', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      await repository.findWithChildren('Q001');
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'Q001' },
        relations: ['children'],
      });
    });
  });

  describe('findAll', () => {
    it('should return all questions', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findAll()).toEqual([mockEntity]);
    });
  });

  describe('create', () => {
    it('should create with generated id', async () => {
      mockRepo.create.mockReturnValue({ ...mockEntity, id: 'QGEN001' });
      mockRepo.save.mockResolvedValue({ ...mockEntity, id: 'QGEN001' });
      const result = await repository.create({ name: 'Risk Tolerance' } as any);
      expect(mockIdGenerator.generate).toHaveBeenCalled();
      expect(result.id).toBe('QGEN001');
    });
  });

  describe('update', () => {
    it('should update existing question', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.findOne.mockResolvedValue(mockEntity);
      mockRepo.save.mockResolvedValue(updated);
      const result = await repository.update('Q001', { name: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should return null when question not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      expect(await repository.update('NOTEXIST', { name: 'X' })).toBeNull();
    });
  });

  describe('remove', () => {
    it('should soft delete', async () => {
      await repository.remove('Q001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('Q001');
    });
  });

  describe('countByName', () => {
    it('should return count', async () => {
      mockRepo.count.mockResolvedValue(2);
      expect(await repository.countByName('Risk Tolerance')).toBe(2);
    });
  });
});

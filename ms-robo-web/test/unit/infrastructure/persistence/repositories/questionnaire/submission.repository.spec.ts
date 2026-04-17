import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SubmissionRelationalRepository } from '@persistence/repositories/questionnaire/submission.repository';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { QuestionAnswerEntity } from '@persistence/entities/questionnaire/question-answer.entity';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';

describe('SubmissionRelationalRepository', () => {
  let repository: SubmissionRelationalRepository;
  let mockSubmissionRepo: any;
  let mockAnswerRepo: any;
  let mockIdGenerator: any;
  let mockQueryBuilder: any;

  const mockSubmission: Partial<QuestionSubmissionEntity> = {
    id: 'SUB001',
    userId: 'USR001',
    questionGoal: 'investment',
    accountId: 'ACC001',
    answerDate: new Date('2024-01-01'),
  };

  const mockAnswer: Partial<QuestionAnswerEntity> = {
    id: 'ANS001',
    submissionId: 'SUB001',
    questionId: 'Q001',
    answer: 'A',
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    };

    mockSubmissionRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      count: jest.fn(),
      softDelete: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    mockAnswerRepo = {
      create: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockIdGenerator = {
      generate: jest.fn().mockResolvedValue('GEN001'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubmissionRelationalRepository,
        {
          provide: getRepositoryToken(QuestionSubmissionEntity),
          useValue: mockSubmissionRepo,
        },
        {
          provide: getRepositoryToken(QuestionAnswerEntity),
          useValue: mockAnswerRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(SubmissionRelationalRepository);
  });

  describe('findById', () => {
    it('should return submission', async () => {
      mockSubmissionRepo.findOne.mockResolvedValue(mockSubmission);
      expect(await repository.findById('SUB001')).toEqual(mockSubmission);
    });
  });

  describe('findByIdWithAnswers', () => {
    it('should return submission with answers and question relations', async () => {
      mockSubmissionRepo.findOne.mockResolvedValue(mockSubmission);
      await repository.findByIdWithAnswers('SUB001');
      expect(mockSubmissionRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'SUB001' },
        relations: ['answers', 'answers.question'],
      });
    });
  });

  describe('findByAccountId', () => {
    it('should return submission by account with portfolio relation', async () => {
      mockSubmissionRepo.findOne.mockResolvedValue(mockSubmission);
      await repository.findByAccountId('ACC001');
      expect(mockSubmissionRepo.findOne).toHaveBeenCalledWith({
        where: { accountId: 'ACC001' },
        relations: ['portfolio'],
      });
    });
  });

  describe('findByUserAndGoal', () => {
    it('should return submissions by user and goal', async () => {
      mockSubmissionRepo.find.mockResolvedValue([mockSubmission]);
      const result = await repository.findByUserAndGoal('USR001', 'investment');
      expect(result).toEqual([mockSubmission]);
    });
  });

  describe('findByUser', () => {
    it('should return submissions for user', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockSubmission]);
      const result = await repository.findByUser('USR001');
      expect(result).toEqual([mockSubmission]);
    });

    it('should apply goal filter', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findByUser('USR001', { questionGoal: 'investment' });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'submission.questionGoal = :questionGoal',
        { questionGoal: 'investment' },
      );
    });

    it('should apply pagination', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findByUser('USR001', {
        paginationOptions: { page: 2, limit: 5 },
      });
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
    });
  });

  describe('findAll', () => {
    it('should return all submissions', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockSubmission]);
      const result = await repository.findAll();
      expect(result).toEqual([mockSubmission]);
    });

    it('should apply userId and questionGoal filters', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findAll({
        userId: 'USR001',
        questionGoal: 'investment',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(2);
    });
  });

  describe('countByUserAndGoal', () => {
    it('should return count', async () => {
      mockSubmissionRepo.count.mockResolvedValue(3);
      expect(await repository.countByUserAndGoal('USR001', 'investment')).toBe(
        3,
      );
    });
  });

  describe('create', () => {
    it('should create submission with generated id', async () => {
      mockSubmissionRepo.create.mockReturnValue({
        ...mockSubmission,
        id: 'GEN001',
      });
      mockSubmissionRepo.save.mockResolvedValue({
        ...mockSubmission,
        id: 'GEN001',
      });
      const result = await repository.create({ userId: 'USR001' } as any);
      expect(result.id).toBe('GEN001');
    });
  });

  describe('createAnswer', () => {
    it('should create answer with generated id', async () => {
      mockAnswerRepo.create.mockReturnValue({ ...mockAnswer, id: 'GEN001' });
      mockAnswerRepo.save.mockResolvedValue({ ...mockAnswer, id: 'GEN001' });
      const result = await repository.createAnswer({
        submissionId: 'SUB001',
        questionId: 'Q001',
        answer: 'A',
      } as any);
      expect(result.id).toBe('GEN001');
    });
  });

  describe('createAnswers', () => {
    it('should create multiple answers with generated ids', async () => {
      const answers = [
        { submissionId: 'SUB001', questionId: 'Q001', answer: 'A' },
        { submissionId: 'SUB001', questionId: 'Q002', answer: 'B' },
      ];
      mockAnswerRepo.create.mockReturnValue(answers);
      mockAnswerRepo.save.mockResolvedValue(answers);
      const result = await repository.createAnswers(answers as any[]);
      expect(result).toEqual(answers);
      expect(mockIdGenerator.generate).toHaveBeenCalledTimes(2);
    });
  });

  describe('update', () => {
    it('should update submission', async () => {
      const updated = { ...mockSubmission, questionGoal: 'savings' };
      mockSubmissionRepo.findOne.mockResolvedValue(mockSubmission);
      mockSubmissionRepo.save.mockResolvedValue(updated);
      const result = await repository.update('SUB001', {
        questionGoal: 'savings',
      });
      expect(result).toEqual(updated);
    });

    it('should return null when not found', async () => {
      mockSubmissionRepo.findOne.mockResolvedValue(null);
      expect(await repository.update('NOTEXIST', {})).toBeNull();
    });
  });

  describe('updateAnswers', () => {
    it('should delete existing and create new answers', async () => {
      mockAnswerRepo.delete.mockResolvedValue(undefined);
      mockAnswerRepo.create.mockReturnValue([]);
      mockAnswerRepo.save.mockResolvedValue([]);

      await repository.updateAnswers(
        'SUB001',
        [{ questionId: 'Q001', answer: 'A' }],
        { updatedBy: 'admin', updatedIp: '127.0.0.1' },
      );

      expect(mockAnswerRepo.delete).toHaveBeenCalledWith({
        submissionId: 'SUB001',
      });
      expect(mockIdGenerator.generate).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should soft delete', async () => {
      await repository.remove('SUB001');
      expect(mockSubmissionRepo.softDelete).toHaveBeenCalledWith('SUB001');
    });
  });
});

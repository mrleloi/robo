import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PortfolioRequestRelationalRepository } from '@persistence/repositories/portfolio-request/portfolio-request.repository';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import {
  createMockQueryBuilder,
  createMockRepository,
  createMockIdGenerator,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('PortfolioRequestRelationalRepository', () => {
  let repository: PortfolioRequestRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;
  let mockIdGenerator: any;

  const mockEntity: Partial<AccountRequestEntity> = {
    id: 'REQ001',
    accountId: 'ACC001',
    requesterId: 'USR001',
    requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
    requestDate: new Date('2024-01-01'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    details: null,
  };

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<AccountRequestEntity>();
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[mockEntity], 1]);
    mockQueryBuilder.getCount.mockResolvedValue(0);

    mockRepo = createMockRepository<AccountRequestEntity>(mockQueryBuilder);
    mockRepo.create.mockImplementation((data: any) => data);
    mockRepo.save.mockImplementation((entity: any) => Promise.resolve(entity));
    mockRepo.findOneOrFail = jest.fn();

    mockIdGenerator = createMockIdGenerator();
    mockIdGenerator.generate.mockResolvedValue('REQ-NEW');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfolioRequestRelationalRepository,
        {
          provide: getRepositoryToken(AccountRequestEntity),
          useValue: mockRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(PortfolioRequestRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with relations', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('REQ001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'REQ001' },
        relations: ['account', 'requester'],
      });
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findById('NONEXIST');
      expect(result).toBeNull();
    });
  });

  describe('findByAccount', () => {
    it('should delegate to findWithFilters with accountId', async () => {
      const result = await repository.findByAccount('ACC001');
      expect(result.data).toEqual([mockEntity]);
      expect(result.total).toBe(1);
    });
  });

  describe('findByRequester', () => {
    it('should delegate to findWithFilters with requesterId', async () => {
      const result = await repository.findByRequester(1);
      expect(result.data).toEqual([mockEntity]);
    });
  });

  describe('findWithFilters', () => {
    it('should apply accountId filter', async () => {
      await repository.findWithFilters({ accountId: 'ACC001' });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.accountId = :accountId',
        { accountId: 'ACC001' },
      );
    });

    it('should apply requesterId filter', async () => {
      await repository.findWithFilters({ requesterId: 5 });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requesterId = :requesterId',
        { requesterId: 5 },
      );
    });

    it('should apply targetUserId filter', async () => {
      await repository.findWithFilters({ targetUserId: 10 });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "request.details->>'targetUserId' = :targetUserId",
        { targetUserId: '10' },
      );
    });

    it('should apply array requestType filter', async () => {
      await repository.findWithFilters({
        requestType: [
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
          AccountRequestType.PORTFOLIO_CHANGE,
        ],
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType IN (:...requestTypes)',
        {
          requestTypes: [
            AccountRequestType.PORTFOLIO_ASSIGNMENT,
            AccountRequestType.PORTFOLIO_CHANGE,
          ],
        },
      );
    });

    it('should apply single requestType filter', async () => {
      await repository.findWithFilters({
        requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType = :requestType',
        { requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT },
      );
    });

    it('should apply array status filter', async () => {
      await repository.findWithFilters({
        status: [
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ],
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status IN (:...statuses)',
        {
          statuses: [
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ],
        },
      );
    });

    it('should apply single status filter', async () => {
      await repository.findWithFilters({
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status = :status',
        { status: AccountRequestStatus.PENDING_APPROVAL },
      );
    });

    it('should apply initiatedBy filter', async () => {
      await repository.findWithFilters({ initiatedBy: 'admin' });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "request.details->>'initiatedBy' = :initiatedBy",
        { initiatedBy: 'admin' },
      );
    });

    it('should apply date range filters', async () => {
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-12-31');
      await repository.findWithFilters({ fromDate, toDate });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestDate >= :fromDate',
        { fromDate },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestDate <= :toDate',
        { toDate },
      );
    });

    it('should use default pagination', async () => {
      await repository.findWithFilters({});
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'request.requestDate',
        'DESC',
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(20);
    });

    it('should apply custom pagination options', async () => {
      await repository.findWithFilters(
        {},
        { page: 2, limit: 10, sortBy: 'status', sortOrder: 'ASC' },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'request.status',
        'ASC',
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });

    it('should calculate totalPages correctly', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([
        [mockEntity, mockEntity],
        25,
      ]);
      const result = await repository.findWithFilters(
        {},
        { page: 1, limit: 10 },
      );
      expect(result.totalPages).toBe(3);
    });
  });

  describe('findPendingApprovals', () => {
    it('should filter by pending approval status', async () => {
      await repository.findPendingApprovals();
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status = :status',
        { status: AccountRequestStatus.PENDING_APPROVAL },
      );
    });
  });

  describe('findPendingUserConfirmations', () => {
    it('should filter by userId and pending user confirmation status', async () => {
      await repository.findPendingUserConfirmations(5);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "request.details->>'targetUserId' = :targetUserId",
        { targetUserId: '5' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status = :status',
        { status: AccountRequestStatus.PENDING_USER_CONFIRMATION },
      );
    });
  });

  describe('hasPendingRequest', () => {
    it('should return true when count > 0', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(2);
      const result = await repository.hasPendingRequest('ACC001');
      expect(result).toBe(true);
    });

    it('should return false when count is 0', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      const result = await repository.hasPendingRequest('ACC001');
      expect(result).toBe(false);
    });

    it('should apply requestType filter when provided', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      await repository.hasPendingRequest(
        'ACC001',
        AccountRequestType.PORTFOLIO_ASSIGNMENT,
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType = :requestType',
        { requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT },
      );
    });
  });

  describe('countCompletedByAccount', () => {
    it('should count completed requests', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(5);
      const result = await repository.countCompletedByAccount('ACC001');
      expect(result).toBe(5);
    });

    it('should apply requestType filter when provided', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(3);
      await repository.countCompletedByAccount(
        'ACC001',
        AccountRequestType.PORTFOLIO_CHANGE,
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType = :requestType',
        { requestType: AccountRequestType.PORTFOLIO_CHANGE },
      );
    });
  });

  describe('create', () => {
    it('should generate id and save entity', async () => {
      const data = {
        accountId: 'ACC001',
        requesterId: 1,
        requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
        requestDate: new Date(),
        status: AccountRequestStatus.DRAFT,
        details: null,
        createdBy: 'admin',
        createdIp: '127.0.0.1',
      };

      await repository.create(data as any);
      expect(mockIdGenerator.generate).toHaveBeenCalled();
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'REQ-NEW', accountId: 'ACC001' }),
      );
      expect(mockRepo.save).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update entity fields', async () => {
      const existing = { ...mockEntity } as AccountRequestEntity;
      mockRepo.findOneOrFail.mockResolvedValue(existing);
      mockRepo.save.mockResolvedValue(existing);

      await repository.update('REQ001', {
        status: AccountRequestStatus.APPROVED,
        approverId: 'ADM001',
        approvedAt: new Date(),
        updatedBy: 'admin',
        updatedIp: TEST_IPS.DEFAULT,
      });

      expect(mockRepo.findOneOrFail).toHaveBeenCalledWith({
        where: { id: 'REQ001' },
      });
      expect(mockRepo.save).toHaveBeenCalled();
    });

    it('should merge details when provided', async () => {
      const existing = {
        ...mockEntity,
        details: { suggestedPortfolioId: 'PF001' },
      } as AccountRequestEntity;
      mockRepo.findOneOrFail.mockResolvedValue(existing);
      mockRepo.save.mockResolvedValue(existing);

      await repository.update('REQ001', {
        details: { userConfirmedAt: '2024-01-01' } as any,
        updatedBy: 'admin',
      });

      expect(existing.details).toEqual(
        expect.objectContaining({
          suggestedPortfolioId: 'PF001',
          userConfirmedAt: '2024-01-01',
        }),
      );
    });

    it('should set updatedIp to null when not provided', async () => {
      const existing = { ...mockEntity } as AccountRequestEntity;
      mockRepo.findOneOrFail.mockResolvedValue(existing);
      mockRepo.save.mockResolvedValue(existing);

      await repository.update('REQ001', { updatedBy: 'admin' });
      expect(existing.updatedIp).toBeNull();
    });

    it('should update rejectionReason and processedAt', async () => {
      const existing = { ...mockEntity } as AccountRequestEntity;
      mockRepo.findOneOrFail.mockResolvedValue(existing);
      mockRepo.save.mockResolvedValue(existing);

      const processedAt = new Date();
      await repository.update('REQ001', {
        rejectionReason: 'Invalid',
        processedAt,
        updatedBy: 'admin',
      });

      expect(existing.rejectionReason).toBe('Invalid');
      expect(existing.processedAt).toEqual(processedAt);
    });
  });
});

import { Repository, SelectQueryBuilder } from 'typeorm';
import { FundingRequestRepositoryAdapter } from '@infrastructure/adapters/funding-request/funding-request-repository.adapter';
import {
  AccountRequestEntity,
  FundDepositDetails,
} from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { Decimal } from 'decimal.js';
import { createRepositoryAdapterTestSetup } from '../../../../helpers/repository-test-utils';

describe('FundingRequestRepositoryAdapter', () => {
  let adapter: FundingRequestRepositoryAdapter;
  let repository: jest.Mocked<Repository<AccountRequestEntity>>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;
  let queryBuilder: jest.Mocked<SelectQueryBuilder<AccountRequestEntity>>;

  const mockFundingRequest: Partial<AccountRequestEntity> = {
    id: 'REQ001',
    accountId: 'ACC001',
    requesterId: 'USR001',
    requestType: AccountRequestType.FUND_DEPOSIT,
    requestDate: new Date('2024-01-01'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal('1000.00'),
    currency: 'SGD',
    details: {
      attachmentKey: 'attachments/test.pdf',
      attachmentName: 'proof.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    } as FundDepositDetails,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
  };

  beforeEach(() => {
    const setup = createRepositoryAdapterTestSetup<AccountRequestEntity>();
    queryBuilder = setup.queryBuilder;
    repository = setup.repository;
    idGenerator = setup.idGenerator;

    adapter = new FundingRequestRepositoryAdapter(repository, idGenerator);
  });

  describe('findById', () => {
    it('should return entity with relations when found', async () => {
      // Arrange
      repository.findOne.mockResolvedValue(
        mockFundingRequest as AccountRequestEntity,
      );

      // Act
      const result = await adapter.findById('REQ001');

      // Assert
      expect(result).toEqual(mockFundingRequest);
      expect(repository.findOne).toHaveBeenCalledWith({
        where: { id: 'REQ001' },
        relations: ['account', 'requester', 'approver'],
      });
    });

    it('should return null when not found', async () => {
      // Arrange
      repository.findOne.mockResolvedValue(null);

      // Act
      const result = await adapter.findById('NOTEXIST');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('findByAccount', () => {
    it('should delegate to findWithFilters with accountId', async () => {
      // Arrange
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockFundingRequest as AccountRequestEntity],
        1,
      ]);

      // Act
      const result = await adapter.findByAccount('ACC001');

      // Assert
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.accountId = :accountId',
        { accountId: 'ACC001' },
      );
    });
  });

  describe('findByRequester', () => {
    it('should delegate to findWithFilters with requesterId', async () => {
      // Arrange
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockFundingRequest as AccountRequestEntity],
        1,
      ]);

      // Act
      const result = await adapter.findByRequester('USR001');

      // Assert
      expect(result.data).toHaveLength(1);
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requesterId = :requesterId',
        { requesterId: 'USR001' },
      );
    });
  });

  describe('findWithFilters', () => {
    beforeEach(() => {
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockFundingRequest as AccountRequestEntity],
        1,
      ]);
    });

    it('should apply default pagination when options not provided', async () => {
      // Act
      await adapter.findWithFilters({});

      // Assert
      expect(queryBuilder.skip).toHaveBeenCalledWith(0); // (1-1) * 20
      expect(queryBuilder.take).toHaveBeenCalledWith(20);
      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'request.requestDate',
        'DESC',
      );
    });

    it('should apply custom pagination', async () => {
      // Act
      await adapter.findWithFilters({}, { page: 2, limit: 10 });

      // Assert
      expect(queryBuilder.skip).toHaveBeenCalledWith(10); // (2-1) * 10
      expect(queryBuilder.take).toHaveBeenCalledWith(10);
    });

    it('should apply custom sorting', async () => {
      // Act
      await adapter.findWithFilters({}, { sortBy: 'amount', sortOrder: 'ASC' });

      // Assert
      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'request.amount',
        'ASC',
      );
    });

    it('should filter by single status', async () => {
      // Act
      await adapter.findWithFilters({ status: AccountRequestStatus.APPROVED });

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status = :status',
        { status: AccountRequestStatus.APPROVED },
      );
    });

    it('should filter by multiple statuses', async () => {
      // Act
      await adapter.findWithFilters({
        status: [
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ],
      });

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status IN (:...statuses)',
        {
          statuses: [
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ],
        },
      );
    });

    it('should filter by date range', async () => {
      // Arrange
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-01-31');

      // Act
      await adapter.findWithFilters({ fromDate, toDate });

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestDate >= :fromDate',
        { fromDate },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestDate <= :toDate',
        { toDate },
      );
    });

    it('should calculate pagination metadata correctly', async () => {
      // Arrange
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockFundingRequest as AccountRequestEntity],
        25,
      ]);

      // Act
      const result = await adapter.findWithFilters({}, { page: 2, limit: 10 });

      // Assert
      expect(result).toEqual({
        data: [mockFundingRequest],
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3, // Math.ceil(25/10)
      });
    });

    it('should always filter by FUND_DEPOSIT type', async () => {
      // Act
      await adapter.findWithFilters({});

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType = :requestType',
        { requestType: AccountRequestType.FUND_DEPOSIT },
      );
    });
  });

  describe('findPendingApprovals', () => {
    it('should delegate to findWithFilters with PENDING_APPROVAL status', async () => {
      // Arrange
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockFundingRequest as AccountRequestEntity],
        1,
      ]);

      // Act
      await adapter.findPendingApprovals();

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.status = :status',
        { status: AccountRequestStatus.PENDING_APPROVAL },
      );
    });
  });

  describe('hasPendingRequest', () => {
    it('should return true when pending request exists', async () => {
      // Arrange
      repository.count.mockResolvedValue(1);

      // Act
      const result = await adapter.hasPendingRequest('ACC001');

      // Assert
      expect(result).toBe(true);
      expect(repository.count).toHaveBeenCalledWith({
        where: {
          accountId: 'ACC001',
          requestType: AccountRequestType.FUND_DEPOSIT,
          status: expect.anything(), // In() operator
        },
      });
    });

    it('should return false when no pending request exists', async () => {
      // Arrange
      repository.count.mockResolvedValue(0);

      // Act
      const result = await adapter.hasPendingRequest('ACC001');

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('create', () => {
    it('should create a new funding request with generated ID', async () => {
      // Arrange
      idGenerator.generate.mockResolvedValue('NEWREQ001');
      repository.create.mockReturnValue(
        mockFundingRequest as AccountRequestEntity,
      );
      repository.save.mockResolvedValue(
        mockFundingRequest as AccountRequestEntity,
      );

      const createData = {
        accountId: 'ACC001',
        requesterId: 'USR001',
        requestDate: new Date('2024-01-01'),
        status: AccountRequestStatus.PENDING_APPROVAL,
        amount: new Decimal('1000.00'),
        currency: 'SGD',
        details: {
          attachmentKey: 'attachments/test.pdf',
          attachmentName: 'proof.pdf',
          attachmentType: 'application/pdf',
          attachmentSize: 1024,
        },
        expiresAt: new Date('2024-02-01'),
        createdBy: 'USR001',
        createdIp: '127.0.0.1',
      };

      // Act
      const result = await adapter.create(createData);

      // Assert
      expect(result).toEqual(mockFundingRequest);
      expect(idGenerator.generate).toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'NEWREQ001',
          requestType: AccountRequestType.FUND_DEPOSIT,
        }),
      );
      expect(repository.save).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update funding request and return updated entity', async () => {
      // Arrange
      const updatedRequest = {
        ...mockFundingRequest,
        status: AccountRequestStatus.APPROVED,
        approverId: 'USR002',
        approvedAt: new Date('2024-01-03'),
      };
      repository.update.mockResolvedValue({ affected: 1 } as any);
      repository.findOne.mockResolvedValue(
        updatedRequest as AccountRequestEntity,
      );

      // Act
      const result = await adapter.update('REQ001', {
        status: AccountRequestStatus.APPROVED,
        approverId: 'USR002',
        approvedAt: new Date('2024-01-03'),
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });

      // Assert
      expect(result).toEqual(updatedRequest);
      expect(repository.update).toHaveBeenCalledWith('REQ001', {
        status: AccountRequestStatus.APPROVED,
        approverId: 'USR002',
        approvedAt: expect.any(Date),
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });
    });

    it('should throw error when entity not found after update', async () => {
      // Arrange
      repository.update.mockResolvedValue({ affected: 1 } as any);
      repository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(
        adapter.update('REQ001', {
          status: AccountRequestStatus.APPROVED,
          updatedBy: 'USR002',
          updatedIp: '127.0.0.1',
        }),
      ).rejects.toThrow('Request REQ001 not found after update');
    });

    it('should only include provided fields in update', async () => {
      // Arrange
      repository.update.mockResolvedValue({ affected: 1 } as any);
      repository.findOne.mockResolvedValue(
        mockFundingRequest as AccountRequestEntity,
      );

      // Act
      await adapter.update('REQ001', {
        status: AccountRequestStatus.REJECTED,
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });

      // Assert
      expect(repository.update).toHaveBeenCalledWith('REQ001', {
        status: AccountRequestStatus.REJECTED,
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });
    });

    it('should include rejection reason when provided', async () => {
      // Arrange
      repository.update.mockResolvedValue({ affected: 1 } as any);
      repository.findOne.mockResolvedValue(
        mockFundingRequest as AccountRequestEntity,
      );

      // Act
      await adapter.update('REQ001', {
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Invalid document',
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });

      // Assert
      expect(repository.update).toHaveBeenCalledWith('REQ001', {
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Invalid document',
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });
    });
  });
});

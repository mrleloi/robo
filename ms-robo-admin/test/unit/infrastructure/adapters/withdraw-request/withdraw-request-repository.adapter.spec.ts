import { Repository, SelectQueryBuilder } from 'typeorm';
import { WithdrawRequestRepositoryAdapter } from '@infrastructure/adapters/withdraw-request/withdraw-request-repository.adapter';
import {
  AccountRequestEntity,
  FundWithdrawalDetails,
} from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { Decimal } from 'decimal.js';
import { createRepositoryAdapterTestSetup } from '../../../../helpers/repository-test-utils';

describe('WithdrawRequestRepositoryAdapter', () => {
  let adapter: WithdrawRequestRepositoryAdapter;
  let repository: jest.Mocked<Repository<AccountRequestEntity>>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;
  let queryBuilder: jest.Mocked<SelectQueryBuilder<AccountRequestEntity>>;

  const mockWithdrawRequest: Partial<AccountRequestEntity> = {
    id: 'REQ001',
    accountId: 'ACC001',
    requesterId: 'USR001',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    requestDate: new Date('2024-01-01'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal('5000.00'),
    currency: 'SGD',
    details: {
      bankAccountNumber: '1234567890',
      bankName: 'DBS Bank',
      bankCode: 'DBSS',
      beneficiaryName: 'John Doe',
      withdrawalMethod: 'bank_transfer',
      purpose: 'Personal withdrawal',
    } as FundWithdrawalDetails,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
  };

  beforeEach(() => {
    const setup = createRepositoryAdapterTestSetup<AccountRequestEntity>();
    queryBuilder = setup.queryBuilder;
    repository = setup.repository;
    idGenerator = setup.idGenerator;

    adapter = new WithdrawRequestRepositoryAdapter(repository, idGenerator);
  });

  describe('findById', () => {
    it('should return entity with relations when found', async () => {
      // Arrange
      repository.findOne.mockResolvedValue(
        mockWithdrawRequest as AccountRequestEntity,
      );

      // Act
      const result = await adapter.findById('REQ001');

      // Assert
      expect(result).toEqual(mockWithdrawRequest);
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
        [mockWithdrawRequest as AccountRequestEntity],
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
        [mockWithdrawRequest as AccountRequestEntity],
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
        [mockWithdrawRequest as AccountRequestEntity],
        1,
      ]);
    });

    it('should apply default pagination when options not provided', async () => {
      // Act
      await adapter.findWithFilters({});

      // Assert
      expect(queryBuilder.skip).toHaveBeenCalledWith(0);
      expect(queryBuilder.take).toHaveBeenCalledWith(20);
      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'request.requestDate',
        'DESC',
      );
    });

    it('should apply custom pagination', async () => {
      // Act
      await adapter.findWithFilters({}, { page: 3, limit: 15 });

      // Assert
      expect(queryBuilder.skip).toHaveBeenCalledWith(30); // (3-1) * 15
      expect(queryBuilder.take).toHaveBeenCalledWith(15);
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

    it('should filter by request type', async () => {
      // Act
      await adapter.findWithFilters({
        requestType: AccountRequestType.FUND_WITHDRAWAL,
      });

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType = :requestType',
        { requestType: AccountRequestType.FUND_WITHDRAWAL },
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

    it('should always filter by withdraw request types', async () => {
      // Act
      await adapter.findWithFilters({});

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'request.requestType IN (:...withdrawTypes)',
        {
          withdrawTypes: [
            AccountRequestType.FUND_WITHDRAWAL,
            AccountRequestType.REQUEST_CANCELLATION,
            AccountRequestType.INVESTMENT_REDEMPTION,
          ],
        },
      );
    });

    it('should calculate pagination metadata correctly', async () => {
      // Arrange
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockWithdrawRequest as AccountRequestEntity],
        50,
      ]);

      // Act
      const result = await adapter.findWithFilters({}, { page: 2, limit: 10 });

      // Assert
      expect(result).toEqual({
        data: [mockWithdrawRequest],
        total: 50,
        page: 2,
        limit: 10,
        totalPages: 5, // Math.ceil(50/10)
      });
    });
  });

  describe('findPendingApprovals', () => {
    it('should delegate to findWithFilters with PENDING_APPROVAL status', async () => {
      // Arrange
      queryBuilder.getManyAndCount.mockResolvedValue([
        [mockWithdrawRequest as AccountRequestEntity],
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
      const result = await adapter.hasPendingRequest(
        'ACC001',
        AccountRequestType.FUND_WITHDRAWAL,
      );

      // Assert
      expect(result).toBe(true);
      expect(repository.count).toHaveBeenCalledWith({
        where: {
          accountId: 'ACC001',
          requestType: AccountRequestType.FUND_WITHDRAWAL,
          status: expect.anything(), // In() operator
        },
      });
    });

    it('should return false when no pending request exists', async () => {
      // Arrange
      repository.count.mockResolvedValue(0);

      // Act
      const result = await adapter.hasPendingRequest(
        'ACC001',
        AccountRequestType.FUND_WITHDRAWAL,
      );

      // Assert
      expect(result).toBe(false);
    });

    it('should check for different request types', async () => {
      // Arrange
      repository.count.mockResolvedValue(1);

      // Act
      await adapter.hasPendingRequest(
        'ACC001',
        AccountRequestType.INVESTMENT_REDEMPTION,
      );

      // Assert
      expect(repository.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          requestType: AccountRequestType.INVESTMENT_REDEMPTION,
        }),
      });
    });
  });

  describe('create', () => {
    it('should create a new withdraw request with generated ID', async () => {
      // Arrange
      idGenerator.generate.mockResolvedValue('NEWREQ001');
      repository.create.mockReturnValue(
        mockWithdrawRequest as AccountRequestEntity,
      );
      repository.save.mockResolvedValue(
        mockWithdrawRequest as AccountRequestEntity,
      );

      const createData = {
        accountId: 'ACC001',
        requesterId: 'USR001',
        requestType: AccountRequestType.FUND_WITHDRAWAL,
        requestDate: new Date('2024-01-01'),
        status: AccountRequestStatus.PENDING_APPROVAL,
        amount: new Decimal('5000.00'),
        currency: 'SGD',
        details: {
          bankAccountNumber: '1234567890',
          bankName: 'DBS Bank',
          bankCode: 'DBSS',
          beneficiaryName: 'John Doe',
          withdrawalMethod: 'bank_transfer',
        },
        expiresAt: new Date('2024-02-01'),
        createdBy: 'USR001',
        createdIp: '127.0.0.1',
      };

      // Act
      const result = await adapter.create(createData);

      // Assert
      expect(result).toEqual(mockWithdrawRequest);
      expect(idGenerator.generate).toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'NEWREQ001',
          requestType: AccountRequestType.FUND_WITHDRAWAL,
        }),
      );
      expect(repository.save).toHaveBeenCalled();
    });

    it('should handle investment redemption request', async () => {
      // Arrange
      idGenerator.generate.mockResolvedValue('NEWREQ002');
      const redemptionRequest = {
        ...mockWithdrawRequest,
        requestType: AccountRequestType.INVESTMENT_REDEMPTION,
      };
      repository.create.mockReturnValue(
        redemptionRequest as AccountRequestEntity,
      );
      repository.save.mockResolvedValue(
        redemptionRequest as AccountRequestEntity,
      );

      // Act
      const result = await adapter.create({
        accountId: 'ACC001',
        requesterId: 'USR001',
        requestType: AccountRequestType.INVESTMENT_REDEMPTION,
        requestDate: new Date('2024-01-01'),
        status: AccountRequestStatus.PENDING_APPROVAL,
        amount: new Decimal('1000.00'),
        currency: 'SGD',
        details: {
          holdingId: 'HLD001',
          instrumentId: 'INS001',
          instrumentName: 'Test Fund',
          quantity: 100,
          redemptionType: 'full',
          settlementCurrency: 'SGD',
        },
        createdBy: 'USR001',
        createdIp: '127.0.0.1',
      });

      // Assert
      expect(result.requestType).toBe(AccountRequestType.INVESTMENT_REDEMPTION);
    });
  });

  describe('update', () => {
    it('should update withdraw request and return updated entity', async () => {
      // Arrange
      const updatedRequest = {
        ...mockWithdrawRequest,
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

    it('should include rejection reason when provided', async () => {
      // Arrange
      repository.update.mockResolvedValue({ affected: 1 } as any);
      repository.findOne.mockResolvedValue(
        mockWithdrawRequest as AccountRequestEntity,
      );

      // Act
      await adapter.update('REQ001', {
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Insufficient funds',
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });

      // Assert
      expect(repository.update).toHaveBeenCalledWith('REQ001', {
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Insufficient funds',
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });
    });

    it('should update details when provided', async () => {
      // Arrange
      repository.update.mockResolvedValue({ affected: 1 } as any);
      repository.findOne.mockResolvedValue(
        mockWithdrawRequest as AccountRequestEntity,
      );

      const updatedDetails = {
        bankAccountNumber: '0987654321',
        bankName: 'OCBC Bank',
        bankCode: 'OCBC',
        beneficiaryName: 'Jane Doe',
        withdrawalMethod: 'bank_transfer' as const,
      };

      // Act
      await adapter.update('REQ001', {
        details: updatedDetails,
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });

      // Assert
      expect(repository.update).toHaveBeenCalledWith('REQ001', {
        details: updatedDetails,
        updatedBy: 'USR002',
        updatedIp: '127.0.0.1',
      });
    });
  });
});

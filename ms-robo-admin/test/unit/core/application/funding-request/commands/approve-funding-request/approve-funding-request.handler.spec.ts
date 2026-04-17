import { ApproveFundingRequestHandler } from '@core/application/funding-request/commands/approve-funding-request/approve-funding-request.handler';
import { ApproveFundingRequestCommand } from '@core/application/funding-request/commands/approve-funding-request/approve-funding-request.command';
import { FundingRequestRepositoryPort } from '@core/application/funding-request/ports/funding-request-repository.port';
import { FundingNotificationPort } from '@core/application/funding-request/ports/notification.port';
import { IdGeneratorPort } from '@core/application/shared/ports';
import {
  AccountBalanceRepository,
  AccountMovementRepository,
} from '@persistence/repositories';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  TradeSource,
  OrderStatus,
} from '@persistence/entities/enums/holdings.enum';
import {
  FundingRequestNotFoundError,
  FundingRequestNotApprovableError,
} from '@core/domain/funding-request/errors';
import { CommandBus } from '@nestjs/cqrs';
import { DataSource, QueryRunner } from 'typeorm';
import { Decimal } from 'decimal.js';
import {
  createMockFundingRequestRepository,
  createMockFundingNotificationPort,
  createMockIdGeneratorPort,
  createMockQueryRunner,
  createMockDataSource,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('ApproveFundingRequestHandler', () => {
  let handler: ApproveFundingRequestHandler;
  let repository: jest.Mocked<FundingRequestRepositoryPort>;
  let notification: jest.Mocked<FundingNotificationPort>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;
  let balanceRepository: jest.Mocked<AccountBalanceRepository>;
  let dataSource: jest.Mocked<DataSource>;
  let commandBus: jest.Mocked<CommandBus>;
  let queryRunner: jest.Mocked<QueryRunner>;

  const mockPendingRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestDate: new Date('2024-01-15'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestType: AccountRequestType.FUND_DEPOSIT,
    amount: new Decimal(10000),
    currency: 'SGD',
    details: {
      attachmentKey: 'funding-requests/USR-00000001/proof.pdf',
      attachmentName: 'proof.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    createdAt: new Date('2024-01-15'),
  };

  const mockCompletedRequest = {
    ...mockPendingRequest,
    status: AccountRequestStatus.COMPLETED,
    approverId: 'USR-00000002',
    approvedAt: new Date(),
    processedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockFundingRequestRepository();
    notification = createMockFundingNotificationPort();
    idGenerator = createMockIdGeneratorPort();

    movementRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByAccountId: jest.fn(),
    } as any;

    balanceRepository = {
      findByAccountAndCurrency: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    } as any;

    queryRunner = createMockQueryRunner() as any;
    dataSource = createMockDataSource(queryRunner as any) as any;

    commandBus = {
      execute: jest.fn().mockResolvedValue(undefined),
    } as any;

    handler = new ApproveFundingRequestHandler(
      repository,
      notification,
      idGenerator,
      movementRepository,
      balanceRepository,
      dataSource,
      commandBus,
    );
  });

  describe('execute', () => {
    it('should approve request and create deposit movement successfully', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
        '192.168.1.1',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      movementRepository.create.mockResolvedValue({} as any);
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.previousStatus).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.currentStatus).toBe(AccountRequestStatus.COMPLETED);
      expect(result.message).toContain('successfully');
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should transition status from PENDING_APPROVAL to COMPLETED', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      // Act
      await handler.execute(command);

      // Assert - Check first update call sets APPROVED
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.APPROVED,
          approverId: 'USR-00000002',
          updatedBy: 'adminuser',
        }),
      );

      // Assert - Check second update call sets COMPLETED
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          status: AccountRequestStatus.COMPLETED,
          updatedBy: 'adminuser',
        }),
      );
    });

    it('should create account movement deposit', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
        TEST_IPS.DEFAULT,
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('AccountMovement');
      expect(movementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'MOV-00000001',
          tradeSource: TradeSource.INTERNAL,
          accountId: 'ACC-00000001',
          transCode: 'DEPOSIT',
          transSubCode: 'FUNDING',
          fCurrency: 'SGD',
          bCurrency: 'SGD',
          fAmount: new Decimal(10000),
          bAmount: new Decimal(10000),
          transStatus: OrderStatus.FILLED,
          remarks: 'Funding request REQ-00000001',
          createdBy: 'adminuser',
          createdIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should call notification.notifyRequestApproved with updated request', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestApproved).toHaveBeenCalledWith(
        mockCompletedRequest,
      );
    });

    it('should throw FundingRequestNotFoundError when request not found', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-NONEXISTENT',
        'USR-00000002',
        'adminuser',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
      expect(movementRepository.create).not.toHaveBeenCalled();
      expect(notification.notifyRequestApproved).not.toHaveBeenCalled();
    });

    it('should throw FundingRequestNotApprovableError when status is APPROVED', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      const alreadyApprovedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.APPROVED,
      };
      repository.findById.mockResolvedValue(alreadyApprovedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotApprovableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
      expect(movementRepository.create).not.toHaveBeenCalled();
    });

    it('should throw FundingRequestNotApprovableError when status is COMPLETED', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      const completedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.COMPLETED,
      };
      repository.findById.mockResolvedValue(completedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotApprovableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw FundingRequestNotApprovableError when status is REJECTED', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      const rejectedRequest = {
        ...mockPendingRequest,
        status: AccountRequestStatus.REJECTED,
      };
      repository.findById.mockResolvedValue(rejectedRequest as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        FundingRequestNotApprovableError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should pass approvedIp to repository update when provided', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
        '192.168.1.100',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'REQ-00000001',
        expect.objectContaining({
          updatedIp: '192.168.1.100',
        }),
      );
    });

    it('should set approvedAt timestamp', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      const beforeExecution = new Date();

      // Act
      await handler.execute(command);

      const afterExecution = new Date();

      // Assert
      const updateCall = repository.update.mock.calls[0][1];
      expect(updateCall.approvedAt).toBeDefined();
      const approvedAt = updateCall.approvedAt!;
      expect(approvedAt.getTime()).toBeGreaterThanOrEqual(
        beforeExecution.getTime() - 1000,
      );
      expect(approvedAt.getTime()).toBeLessThanOrEqual(
        afterExecution.getTime() + 1000,
      );
    });

    it('should set processedAt timestamp when completing', async () => {
      // Arrange
      const command = new ApproveFundingRequestCommand(
        'REQ-00000001',
        'USR-00000002',
        'adminuser',
      );

      repository.findById
        .mockResolvedValueOnce(mockPendingRequest as any)
        .mockResolvedValueOnce(mockCompletedRequest as any);
      idGenerator.generate
        .mockResolvedValueOnce('MOV-00000001')
        .mockResolvedValueOnce('BAL-00000001');
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      balanceRepository.create.mockResolvedValue({} as any);

      const beforeExecution = new Date();

      // Act
      await handler.execute(command);

      const afterExecution = new Date();

      // Assert - Second update call should have processedAt
      const completedUpdateCall = repository.update.mock.calls[1][1];
      expect(completedUpdateCall.processedAt).toBeDefined();
      const processedAt = completedUpdateCall.processedAt!;
      expect(processedAt.getTime()).toBeGreaterThanOrEqual(
        beforeExecution.getTime() - 1000,
      );
      expect(processedAt.getTime()).toBeLessThanOrEqual(
        afterExecution.getTime() + 1000,
      );
    });
  });
});

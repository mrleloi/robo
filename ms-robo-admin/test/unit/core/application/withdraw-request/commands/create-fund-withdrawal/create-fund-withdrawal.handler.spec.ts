import { Decimal } from 'decimal.js';
import { CreateFundWithdrawalHandler } from '@core/application/withdraw-request/commands/create-fund-withdrawal/create-fund-withdrawal.handler';
import { CreateFundWithdrawalCommand } from '@core/application/withdraw-request/commands/create-fund-withdrawal/create-fund-withdrawal.command';
import { AccountRepository } from '@persistence/repositories';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  DuplicatePendingRequestError,
  AccountNotFoundError,
  InvalidAmountError,
  InvalidBankDetailsError,
} from '@core/domain/withdraw-request/errors';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CreateFundWithdrawalHandler', () => {
  let handler: CreateFundWithdrawalHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;
  let accountRepository: jest.Mocked<AccountRepository>;

  const mockAccount = {
    id: 'ACC-00000001',
    name: 'Test Account',
    userId: 'USR-00000001',
    status: 'ACTIVE',
  };

  const validBankDetails = {
    bankAccountNumber: '1234567890',
    bankName: 'Test Bank',
    bankCode: 'TESTBK01',
    beneficiaryName: 'John Doe',
    withdrawalMethod: 'bank_transfer' as const,
    purpose: 'Personal use',
  };

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.DRAFT,
    amount: new Decimal('1000'),
    currency: 'USD',
    details: validBankDetails,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    accountRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findByAgent: jest.fn(),
      findByStatus: jest.fn(),
      findDefaultByUserId: jest.fn(),
      isOwnedByUser: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<AccountRepository>;

    handler = new CreateFundWithdrawalHandler(
      repository,
      notification,
      accountRepository,
    );
  });

  describe('execute', () => {
    it('should create fund withdrawal request successfully', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        validBankDetails,
        'USR-00000001',
        '192.168.1.1',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.status).toBe(AccountRequestStatus.DRAFT);
      expect(result.message).toBe(
        'Fund withdrawal request created successfully',
      );
    });

    it('should throw AccountNotFoundError when account does not exist', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-99999999',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidAmountError for zero amount', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('0'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAmountError,
      );
    });

    it('should throw InvalidAmountError for negative amount', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('-100'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAmountError,
      );
    });

    it('should throw InvalidBankDetailsError when bank account number is missing', async () => {
      // Arrange
      const invalidBankDetails = {
        ...validBankDetails,
        bankAccountNumber: '',
      };

      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        invalidBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidBankDetailsError,
      );
    });

    it('should throw InvalidBankDetailsError when bank name is missing', async () => {
      // Arrange
      const invalidBankDetails = {
        ...validBankDetails,
        bankName: '',
      };

      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        invalidBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidBankDetailsError,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should call repository.create with correct data', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('500'),
        'THB',
        validBankDetails,
        'admin',
        TEST_IPS.DEFAULT,
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'USR-00000001',
          requestType: AccountRequestType.FUND_WITHDRAWAL,
          status: AccountRequestStatus.DRAFT,
          amount: new Decimal('500'),
          currency: 'THB',
          details: validBankDetails,
          createdBy: 'admin',
          createdIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should send notification after creating request', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockRequest,
      );
    });

    it('should set expiry date 30 days from now', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      const createCall = repository.create.mock.calls[0][0];
      const expectedExpiry = new Date();
      expectedExpiry.setDate(expectedExpiry.getDate() + 30);

      // Allow 1 minute tolerance for test execution time
      const expiryDiff = Math.abs(
        createCall.expiresAt!.getTime() - expectedExpiry.getTime(),
      );
      expect(expiryDiff).toBeLessThan(60000);
    });

    it('should check for pending requests with correct type', async () => {
      // Arrange
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal('1000'),
        'USD',
        validBankDetails,
        'USR-00000001',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.hasPendingRequest).toHaveBeenCalledWith(
        'ACC-00000001',
        AccountRequestType.FUND_WITHDRAWAL,
      );
    });
  });
});

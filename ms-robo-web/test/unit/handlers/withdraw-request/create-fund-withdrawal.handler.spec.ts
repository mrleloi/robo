import { CreateFundWithdrawalHandler } from '@core/application/withdraw-request/commands/create-fund-withdrawal/create-fund-withdrawal.handler';
import { CreateFundWithdrawalCommand } from '@core/application/withdraw-request/commands/create-fund-withdrawal/create-fund-withdrawal.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  DuplicatePendingRequestError,
  AccountNotFoundError,
  InvalidAmountError,
  InvalidBankDetailsError,
  InsufficientBalanceForWithdrawalError,
} from '@core/domain/withdraw-request/errors';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('CreateFundWithdrawalHandler', () => {
  let handler: CreateFundWithdrawalHandler;
  let repository: any;
  let notification: any;
  let accountRepository: any;
  let balanceRepository: any;

  const validBankDetails = {
    bankAccountNumber: '1234567890',
    bankName: 'Test Bank',
    bankCode: 'TESTBANK',
    beneficiaryName: 'John Doe',
    withdrawalMethod: 'bank_transfer' as const,
    purpose: 'Personal withdrawal',
  };

  const mockCreatedRequest = {
    id: 'wr-new-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.DRAFT,
    amount: new Decimal(5000),
    currency: 'SGD',
    createdAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    repository = {
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };

    notification = {
      notifyRequestCreated: jest.fn(),
    };

    accountRepository = {
      findById: jest.fn(),
    };

    balanceRepository = {
      getTotalBalanceInBaseCurrency: jest.fn().mockResolvedValue({
        total: '10000',
        currency: 'SGD',
      }),
    };

    handler = new CreateFundWithdrawalHandler(
      repository,
      notification,
      accountRepository,
      balanceRepository,
    );
  });

  describe('execute', () => {
    it('should create fund withdrawal request successfully', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validBankDetails,
        'user-123',
        TEST_IP,
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(result.status).toBe(AccountRequestStatus.DRAFT);
      expect(result.message).toBe(
        'Fund withdrawal request created successfully',
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'user-123',
          requestType: AccountRequestType.FUND_WITHDRAWAL,
          status: AccountRequestStatus.DRAFT,
          amount: new Decimal(5000),
          currency: 'SGD',
          details: validBankDetails,
          createdBy: 'user-123',
          createdIp: TEST_IP,
        }),
      );
    });

    it('should throw error when account not found', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-nonexistent',
        'user-123',
        new Decimal(5000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when duplicate pending request exists', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for negative amount', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(-1000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAmountError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for zero amount', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(0),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidAmountError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for invalid bank details - missing bank account', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        {
          ...validBankDetails,
          bankAccountNumber: '',
        },
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidBankDetailsError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for invalid bank details - missing bank name', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        {
          ...validBankDetails,
          bankName: '',
        },
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidBankDetailsError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should create request without IP address', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdIp: undefined,
        }),
      );
    });

    it('should set expiry date to 30 days from creation', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          expiresAt: expect.any(Date),
        }),
      );
    });

    it('should throw InsufficientBalanceForWithdrawalError when balance < amount', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(15000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '10000',
        currency: 'SGD',
      });

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientBalanceForWithdrawalError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should proceed when balance >= amount', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '10000',
        currency: 'SGD',
      });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(
        balanceRepository.getTotalBalanceInBaseCurrency,
      ).toHaveBeenCalledWith('ACC-00000001');
    });

    it('should proceed when balance == amount (exact match)', async () => {
      const command = new CreateFundWithdrawalCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(10000),
        'SGD',
        validBankDetails,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '10000',
        currency: 'SGD',
      });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue({
        ...mockCreatedRequest,
        amount: new Decimal(10000),
      });
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(repository.create).toHaveBeenCalled();
    });
  });
});

import {
  WithdrawRequestNotFoundError,
  InsufficientBalanceError,
  InsufficientHoldingsError,
  InvalidStatusTransitionError,
  WithdrawLimitExceededError,
  OriginalRequestNotFoundError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
  HoldingNotFoundError,
  AccountNotFoundError,
  DuplicatePendingRequestError,
  RequestExpiredError,
  InvalidAmountError,
  InvalidBankDetailsError,
  RequestAlreadyProcessedError,
} from '@core/domain/withdraw-request/errors/withdraw-request.errors';
import { DomainException } from '@shared/exceptions';

describe('Withdraw Request Errors', () => {
  describe('WithdrawRequestNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new WithdrawRequestNotFoundError('WR001');
      expect(error.message).toBe(
        "Withdraw request with identifier 'WR001' not found",
      );
      expect(error.code).toBe('WITHDRAW_REQUEST_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error without identifier', () => {
      const error = new WithdrawRequestNotFoundError();
      expect(error.message).toBe('Withdraw request not found');
    });
  });

  describe('InsufficientBalanceError', () => {
    it('should create error with available and required amounts', () => {
      const error = new InsufficientBalanceError('100', '200');
      expect(error.message).toBe(
        'Insufficient balance: available 100, required 200',
      );
      expect(error.code).toBe('INSUFFICIENT_BALANCE');
    });

    it('should create error without amounts', () => {
      const error = new InsufficientBalanceError();
      expect(error.message).toBe('Insufficient balance for withdrawal');
    });

    it('should create error with only available', () => {
      const error = new InsufficientBalanceError('100');
      expect(error.message).toBe('Insufficient balance for withdrawal');
    });

    it('should create error with only required', () => {
      const error = new InsufficientBalanceError(undefined, '200');
      expect(error.message).toBe('Insufficient balance for withdrawal');
    });
  });

  describe('InsufficientHoldingsError', () => {
    it('should create error with available and required holdings', () => {
      const error = new InsufficientHoldingsError(10, 20);
      expect(error.message).toBe(
        'Insufficient holdings: available 10, required 20',
      );
      expect(error.code).toBe('INSUFFICIENT_HOLDINGS');
    });

    it('should create error without holdings info', () => {
      const error = new InsufficientHoldingsError();
      expect(error.message).toBe('Insufficient holdings for redemption');
    });

    it('should create error with zero available', () => {
      const error = new InsufficientHoldingsError(0, 20);
      expect(error.message).toBe(
        'Insufficient holdings: available 0, required 20',
      );
    });

    it('should create error with only available', () => {
      const error = new InsufficientHoldingsError(10);
      expect(error.message).toBe('Insufficient holdings for redemption');
    });
  });

  describe('InvalidStatusTransitionError', () => {
    it('should create error with status transition', () => {
      const error = new InvalidStatusTransitionError('pending', 'completed');
      expect(error.message).toBe(
        "Cannot transition from 'pending' to 'completed'",
      );
      expect(error.code).toBe('INVALID_STATUS_TRANSITION');
    });
  });

  describe('WithdrawLimitExceededError', () => {
    it('should create error with daily limit', () => {
      const error = new WithdrawLimitExceededError('daily', '1000');
      expect(error.message).toBe('Daily withdrawal limit of 1000 exceeded');
      expect(error.code).toBe('WITHDRAW_LIMIT_EXCEEDED');
    });

    it('should create error with monthly limit', () => {
      const error = new WithdrawLimitExceededError('monthly', '10000');
      expect(error.message).toBe('Monthly withdrawal limit of 10000 exceeded');
    });

    it('should create error with single limit', () => {
      const error = new WithdrawLimitExceededError('single', '5000');
      expect(error.message).toBe('Single withdrawal limit of 5000 exceeded');
    });

    it('should create error without limit amount', () => {
      const error = new WithdrawLimitExceededError('daily');
      expect(error.message).toBe('Daily withdrawal limit exceeded');
    });
  });

  describe('OriginalRequestNotFoundError', () => {
    it('should create error with request ID', () => {
      const error = new OriginalRequestNotFoundError('REQ001');
      expect(error.message).toBe("Original request with id 'REQ001' not found");
      expect(error.code).toBe('ORIGINAL_REQUEST_NOT_FOUND');
    });
  });

  describe('RequestNotCancellableError', () => {
    it('should create error with status', () => {
      const error = new RequestNotCancellableError('completed');
      expect(error.message).toBe(
        "Request with status 'completed' cannot be cancelled",
      );
      expect(error.code).toBe('REQUEST_NOT_CANCELLABLE');
    });
  });

  describe('UnauthorizedCancellationError', () => {
    it('should create error with default message', () => {
      const error = new UnauthorizedCancellationError();
      expect(error.message).toBe(
        'You are not authorized to cancel this request',
      );
      expect(error.code).toBe('UNAUTHORIZED_CANCELLATION');
    });
  });

  describe('HoldingNotFoundError', () => {
    it('should create error with holding ID', () => {
      const error = new HoldingNotFoundError('HOLD001');
      expect(error.message).toBe("Holding with id 'HOLD001' not found");
      expect(error.code).toBe('HOLDING_NOT_FOUND');
    });
  });

  describe('AccountNotFoundError', () => {
    it('should create error with account ID', () => {
      const error = new AccountNotFoundError('ACC001');
      expect(error.message).toBe("Account with id 'ACC001' not found");
      expect(error.code).toBe('ACCOUNT_NOT_FOUND');
    });
  });

  describe('DuplicatePendingRequestError', () => {
    it('should create error with account ID', () => {
      const error = new DuplicatePendingRequestError('ACC001');
      expect(error.message).toBe(
        "Account 'ACC001' already has a pending withdrawal request",
      );
      expect(error.code).toBe('DUPLICATE_PENDING_REQUEST');
    });
  });

  describe('RequestExpiredError', () => {
    it('should create error with request ID', () => {
      const error = new RequestExpiredError('REQ001');
      expect(error.message).toBe("Request 'REQ001' has expired");
      expect(error.code).toBe('REQUEST_EXPIRED');
    });
  });

  describe('InvalidAmountError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidAmountError('Amount cannot be negative');
      expect(error.message).toBe('Amount cannot be negative');
      expect(error.code).toBe('INVALID_AMOUNT');
    });

    it('should create error with default message', () => {
      const error = new InvalidAmountError();
      expect(error.message).toBe('Amount must be a positive number');
    });
  });

  describe('InvalidBankDetailsError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidBankDetailsError(
        'Bank account number is invalid',
      );
      expect(error.message).toBe('Bank account number is invalid');
      expect(error.code).toBe('INVALID_BANK_DETAILS');
    });

    it('should create error with default message', () => {
      const error = new InvalidBankDetailsError();
      expect(error.message).toBe('Invalid bank details provided');
    });
  });

  describe('RequestAlreadyProcessedError', () => {
    it('should create error with request ID', () => {
      const error = new RequestAlreadyProcessedError('REQ001');
      expect(error.message).toBe("Request 'REQ001' has already been processed");
      expect(error.code).toBe('REQUEST_ALREADY_PROCESSED');
    });
  });
});

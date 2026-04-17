import { Decimal } from 'decimal.js';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services/withdraw-validation.service';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  InvalidStatusTransitionError,
  InvalidAmountError,
  InvalidBankDetailsError,
} from '@core/domain/withdraw-request/errors';
import type { FundWithdrawalDetails } from '@persistence/entities/account/account-request.entity';

describe('WithdrawValidationService', () => {
  describe('validateAmount', () => {
    describe('valid amounts', () => {
      it('should not throw for valid positive amount (number)', () => {
        expect(() =>
          WithdrawValidationService.validateAmount(100),
        ).not.toThrow();
        expect(() =>
          WithdrawValidationService.validateAmount(1000),
        ).not.toThrow();
        expect(() =>
          WithdrawValidationService.validateAmount(0.01),
        ).not.toThrow();
      });

      it('should not throw for valid positive amount (Decimal)', () => {
        expect(() =>
          WithdrawValidationService.validateAmount(new Decimal(100)),
        ).not.toThrow();
        expect(() =>
          WithdrawValidationService.validateAmount(new Decimal('999.99')),
        ).not.toThrow();
        expect(() =>
          WithdrawValidationService.validateAmount(new Decimal('0.001')),
        ).not.toThrow();
      });

      it('should not throw for valid positive amount (string)', () => {
        expect(() =>
          WithdrawValidationService.validateAmount('500'),
        ).not.toThrow();
        expect(() =>
          WithdrawValidationService.validateAmount('1234.56'),
        ).not.toThrow();
      });
    });

    describe('invalid amounts', () => {
      it('should throw InvalidAmountError for zero', () => {
        expect(() => WithdrawValidationService.validateAmount(0)).toThrow(
          InvalidAmountError,
        );
        expect(() =>
          WithdrawValidationService.validateAmount(new Decimal(0)),
        ).toThrow(InvalidAmountError);
        expect(() => WithdrawValidationService.validateAmount('0')).toThrow(
          InvalidAmountError,
        );
      });

      it('should throw InvalidAmountError for negative amount', () => {
        expect(() => WithdrawValidationService.validateAmount(-100)).toThrow(
          InvalidAmountError,
        );
        expect(() => WithdrawValidationService.validateAmount(-0.01)).toThrow(
          InvalidAmountError,
        );
      });

      it('should throw InvalidAmountError for negative Decimal', () => {
        expect(() =>
          WithdrawValidationService.validateAmount(new Decimal(-500)),
        ).toThrow(InvalidAmountError);
        expect(() =>
          WithdrawValidationService.validateAmount(new Decimal('-0.001')),
        ).toThrow(InvalidAmountError);
      });

      it('should throw for invalid string amount (NaN)', () => {
        // Decimal.js throws its own error for invalid strings
        expect(() =>
          WithdrawValidationService.validateAmount('invalid'),
        ).toThrow();
        expect(() => WithdrawValidationService.validateAmount('abc')).toThrow();
      });
    });
  });

  describe('validateBankDetails', () => {
    const createValidBankDetails = (): FundWithdrawalDetails => ({
      bankAccountNumber: '1234567890',
      bankName: 'Test Bank',
      bankCode: 'TESTBK',
      beneficiaryName: 'John Doe',
      withdrawalMethod: 'bank_transfer',
    });

    describe('valid bank details', () => {
      it('should not throw for valid bank details', () => {
        const validDetails = createValidBankDetails();
        expect(() =>
          WithdrawValidationService.validateBankDetails(validDetails),
        ).not.toThrow();
      });

      it('should not throw for valid details with optional purpose', () => {
        const validDetails = createValidBankDetails();
        validDetails.purpose = 'Personal savings withdrawal';
        expect(() =>
          WithdrawValidationService.validateBankDetails(validDetails),
        ).not.toThrow();
      });

      it('should not throw for cheque withdrawal method', () => {
        const validDetails = createValidBankDetails();
        validDetails.withdrawalMethod = 'cheque';
        expect(() =>
          WithdrawValidationService.validateBankDetails(validDetails),
        ).not.toThrow();
      });

      it('should not throw for cash withdrawal method', () => {
        const validDetails = createValidBankDetails();
        validDetails.withdrawalMethod = 'cash';
        expect(() =>
          WithdrawValidationService.validateBankDetails(validDetails),
        ).not.toThrow();
      });
    });

    describe('missing required fields', () => {
      it('should throw InvalidBankDetailsError when bankName is missing', () => {
        const details = createValidBankDetails();
        details.bankName = '';
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);

        details.bankName = '   '; // whitespace only
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when accountNumber is missing', () => {
        const details = createValidBankDetails();
        details.bankAccountNumber = '';
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);

        details.bankAccountNumber = '   '; // whitespace only
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when accountHolderName (beneficiaryName) is missing', () => {
        const details = createValidBankDetails();
        details.beneficiaryName = '';
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);

        details.beneficiaryName = '   '; // whitespace only
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bankCode is missing', () => {
        const details = createValidBankDetails();
        details.bankCode = '';
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);

        details.bankCode = '   '; // whitespace only
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when withdrawalMethod is missing', () => {
        const details = createValidBankDetails();
        (details as any).withdrawalMethod = '';
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);

        (details as any).withdrawalMethod = null;
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bank details is null', () => {
        expect(() =>
          WithdrawValidationService.validateBankDetails(
            null as unknown as FundWithdrawalDetails,
          ),
        ).toThrow();
      });

      it('should throw InvalidBankDetailsError for invalid withdrawal method', () => {
        const details = createValidBankDetails();
        (details as any).withdrawalMethod = 'wire_transfer'; // invalid method
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });
    });
  });

  describe('validateStatusTransition', () => {
    describe('valid transitions', () => {
      it('should allow DRAFT -> PENDING_APPROVAL', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).not.toThrow();
      });

      it('should allow DRAFT -> CANCELLED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.CANCELLED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> APPROVED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> REJECTED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.REJECTED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> CANCELLED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.CANCELLED,
          ),
        ).not.toThrow();
      });

      it('should allow APPROVED -> PROCESSING', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.APPROVED,
            AccountRequestStatus.PROCESSING,
          ),
        ).not.toThrow();
      });

      it('should allow PROCESSING -> COMPLETED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PROCESSING,
            AccountRequestStatus.COMPLETED,
          ),
        ).not.toThrow();
      });

      it('should allow PROCESSING -> FAILED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PROCESSING,
            AccountRequestStatus.FAILED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_USER_CONFIRMATION -> APPROVED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_USER_CONFIRMATION,
            AccountRequestStatus.APPROVED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_USER_CONFIRMATION -> CANCELLED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_USER_CONFIRMATION,
            AccountRequestStatus.CANCELLED,
          ),
        ).not.toThrow();
      });
    });

    describe('invalid transitions', () => {
      it('should throw for DRAFT -> COMPLETED (skipping states)', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for DRAFT -> APPROVED (skipping PENDING_APPROVAL)', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for REJECTED -> APPROVED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.REJECTED,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for COMPLETED -> PENDING_APPROVAL', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.COMPLETED,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for COMPLETED -> any status', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.COMPLETED,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(InvalidStatusTransitionError);

        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.COMPLETED,
            AccountRequestStatus.PROCESSING,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for CANCELLED -> any status', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.CANCELLED,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).toThrow(InvalidStatusTransitionError);

        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.CANCELLED,
            AccountRequestStatus.DRAFT,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for FAILED -> any status', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.FAILED,
            AccountRequestStatus.PROCESSING,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for PENDING_APPROVAL -> COMPLETED (skipping APPROVED and PROCESSING)', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });
    });
  });

  describe('canTransitionTo', () => {
    it('should return true for valid transitions', () => {
      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(true);

      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(true);

      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.APPROVED,
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(true);
    });

    it('should return false for invalid transitions', () => {
      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);

      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.COMPLETED,
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);

      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.REJECTED,
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);
    });
  });

  describe('isFinalStatus', () => {
    it('should return true for COMPLETED', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.COMPLETED),
      ).toBe(true);
    });

    it('should return true for REJECTED', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.REJECTED),
      ).toBe(true);
    });

    it('should return true for CANCELLED', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.CANCELLED),
      ).toBe(true);
    });

    it('should return true for FAILED', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.FAILED),
      ).toBe(true);
    });

    it('should return false for DRAFT', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.DRAFT),
      ).toBe(false);
    });

    it('should return false for PENDING_APPROVAL', () => {
      expect(
        WithdrawValidationService.isFinalStatus(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(false);
    });

    it('should return false for APPROVED', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.APPROVED),
      ).toBe(false);
    });

    it('should return false for PROCESSING', () => {
      expect(
        WithdrawValidationService.isFinalStatus(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(false);
    });

    it('should return false for PENDING_USER_CONFIRMATION', () => {
      expect(
        WithdrawValidationService.isFinalStatus(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe(false);
    });
  });

  describe('canBeCancelled', () => {
    it('should return true for DRAFT', () => {
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.DRAFT),
      ).toBe(true);
    });

    it('should return true for PENDING_APPROVAL', () => {
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(true);
    });

    it('should return false for APPROVED', () => {
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.APPROVED),
      ).toBe(false);
    });

    it('should return false for PROCESSING', () => {
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(false);
    });

    it('should return false for COMPLETED', () => {
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);
    });

    it('should return false for REJECTED', () => {
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.REJECTED),
      ).toBe(false);
    });

    it('should return false for CANCELLED', () => {
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe(false);
    });

    it('should return false for FAILED', () => {
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.FAILED),
      ).toBe(false);
    });
  });

  describe('validateRedemptionQuantity', () => {
    describe('valid quantities', () => {
      it('should not throw for valid partial redemption', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            50,
            100,
            'partial',
          ),
        ).not.toThrow();
      });

      it('should not throw for full redemption with exact quantity', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            100,
            100,
            'full',
          ),
        ).not.toThrow();
      });

      it('should not throw for partial redemption with exact available quantity', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            100,
            100,
            'partial',
          ),
        ).not.toThrow();
      });
    });

    describe('invalid quantities', () => {
      it('should throw InvalidAmountError for zero quantity', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            0,
            100,
            'partial',
          ),
        ).toThrow(InvalidAmountError);
      });

      it('should throw InvalidAmountError for negative quantity', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            -10,
            100,
            'partial',
          ),
        ).toThrow(InvalidAmountError);
      });

      it('should throw InvalidAmountError when requested exceeds available', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            150,
            100,
            'partial',
          ),
        ).toThrow(InvalidAmountError);
      });

      it('should throw InvalidAmountError for full redemption with partial quantity', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(50, 100, 'full'),
        ).toThrow(InvalidAmountError);
      });
    });
  });

  describe('getRequestTypeDisplayName', () => {
    it('should return Fund Withdrawal for FUND_WITHDRAWAL', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.FUND_WITHDRAWAL,
        ),
      ).toBe('Fund Withdrawal');
    });

    it('should return Fund Deposit for FUND_DEPOSIT', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.FUND_DEPOSIT,
        ),
      ).toBe('Fund Deposit');
    });

    it('should return Request Cancellation for REQUEST_CANCELLATION', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.REQUEST_CANCELLATION,
        ),
      ).toBe('Request Cancellation');
    });

    it('should return Investment Redemption for INVESTMENT_REDEMPTION', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.INVESTMENT_REDEMPTION,
        ),
      ).toBe('Investment Redemption');
    });

    it('should return Portfolio Assignment for PORTFOLIO_ASSIGNMENT', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
        ),
      ).toBe('Portfolio Assignment');
    });

    it('should return Portfolio Change for PORTFOLIO_CHANGE', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.PORTFOLIO_CHANGE,
        ),
      ).toBe('Portfolio Change');
    });

    it('should return the type itself for unknown types', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          'unknown_type' as AccountRequestType,
        ),
      ).toBe('unknown_type');
    });
  });

  describe('getStatusDisplayName', () => {
    it('should return Draft for DRAFT', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.DRAFT,
        ),
      ).toBe('Draft');
    });

    it('should return Pending Approval for PENDING_APPROVAL', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe('Pending Approval');
    });

    it('should return Approved for APPROVED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe('Approved');
    });

    it('should return Rejected for REJECTED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.REJECTED,
        ),
      ).toBe('Rejected');
    });

    it('should return Completed for COMPLETED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe('Completed');
    });

    it('should return Cancelled for CANCELLED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe('Cancelled');
    });

    it('should return Processing for PROCESSING', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe('Processing');
    });

    it('should return Failed for FAILED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.FAILED,
        ),
      ).toBe('Failed');
    });

    it('should return Pending User Confirmation for PENDING_USER_CONFIRMATION', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe('Pending User Confirmation');
    });

    it('should return the status itself for unknown statuses', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          'unknown_status' as AccountRequestStatus,
        ),
      ).toBe('unknown_status');
    });
  });
});

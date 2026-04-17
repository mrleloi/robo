import { Decimal } from 'decimal.js';
import { WithdrawValidationService } from './withdraw-validation.service';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  InvalidStatusTransitionError,
  InvalidAmountError,
  InvalidBankDetailsError,
} from '../errors';
import type { FundWithdrawalDetails } from '@persistence/entities/account/account-request.entity';

describe('WithdrawValidationService', () => {
  describe('validateStatusTransition', () => {
    describe('valid transitions from DRAFT', () => {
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
    });

    describe('valid transitions from PENDING_USER_CONFIRMATION', () => {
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

    describe('valid transitions from PENDING_APPROVAL', () => {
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
    });

    describe('valid transitions from APPROVED', () => {
      it('should allow APPROVED -> PROCESSING', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.APPROVED,
            AccountRequestStatus.PROCESSING,
          ),
        ).not.toThrow();
      });
    });

    describe('valid transitions from PROCESSING', () => {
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
    });

    describe('invalid transitions', () => {
      it('should throw for PENDING_APPROVAL -> COMPLETED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for APPROVED -> REJECTED', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.APPROVED,
            AccountRequestStatus.REJECTED,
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
      });

      it('should throw for REJECTED -> any status', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.REJECTED,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for CANCELLED -> any status', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.CANCELLED,
            AccountRequestStatus.APPROVED,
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

      it('should throw for DRAFT -> APPROVED (skipping pending)', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.APPROVED,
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
          AccountRequestStatus.PROCESSING,
          AccountRequestStatus.COMPLETED,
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
          AccountRequestStatus.DRAFT,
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
    it('should return true for final statuses', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.COMPLETED),
      ).toBe(true);
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.REJECTED),
      ).toBe(true);
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.CANCELLED),
      ).toBe(true);
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.FAILED),
      ).toBe(true);
    });

    it('should return false for non-final statuses', () => {
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.DRAFT),
      ).toBe(false);
      expect(
        WithdrawValidationService.isFinalStatus(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(false);
      expect(
        WithdrawValidationService.isFinalStatus(AccountRequestStatus.APPROVED),
      ).toBe(false);
      expect(
        WithdrawValidationService.isFinalStatus(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(false);
      expect(
        WithdrawValidationService.isFinalStatus(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe(false);
    });
  });

  describe('canBeCancelled', () => {
    it('should return true for cancellable statuses', () => {
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.DRAFT),
      ).toBe(true);
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(true);
    });

    it('should return false for non-cancellable statuses', () => {
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.APPROVED),
      ).toBe(false);
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(false);
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.REJECTED),
      ).toBe(false);
      expect(
        WithdrawValidationService.canBeCancelled(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe(false);
      expect(
        WithdrawValidationService.canBeCancelled(AccountRequestStatus.FAILED),
      ).toBe(false);
    });
  });

  describe('validateAmount', () => {
    it('should not throw for valid positive amounts', () => {
      expect(() => WithdrawValidationService.validateAmount(100)).not.toThrow();
      expect(() =>
        WithdrawValidationService.validateAmount(1000),
      ).not.toThrow();
      expect(() =>
        WithdrawValidationService.validateAmount(500000),
      ).not.toThrow();
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal(10000)),
      ).not.toThrow();
      expect(() =>
        WithdrawValidationService.validateAmount('5000'),
      ).not.toThrow();
    });

    it('should not throw for small positive amounts', () => {
      expect(() =>
        WithdrawValidationService.validateAmount(0.01),
      ).not.toThrow();
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal('0.001')),
      ).not.toThrow();
    });

    it('should throw InvalidAmountError for zero', () => {
      expect(() => WithdrawValidationService.validateAmount(0)).toThrow(
        InvalidAmountError,
      );
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal(0)),
      ).toThrow(InvalidAmountError);
    });

    it('should throw InvalidAmountError for negative amounts', () => {
      expect(() => WithdrawValidationService.validateAmount(-100)).toThrow(
        InvalidAmountError,
      );
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal(-500)),
      ).toThrow(InvalidAmountError);
      expect(() => WithdrawValidationService.validateAmount('-1000')).toThrow(
        InvalidAmountError,
      );
    });

    it('should throw for invalid string amount', () => {
      // Decimal.js throws its own error for invalid strings
      expect(() =>
        WithdrawValidationService.validateAmount('invalid'),
      ).toThrow();
    });
  });

  describe('validateBankDetails', () => {
    const createValidBankDetails = (): FundWithdrawalDetails => ({
      bankAccountNumber: '1234567890',
      bankName: 'Test Bank',
      bankCode: 'TEST001',
      beneficiaryName: 'John Doe',
      withdrawalMethod: 'bank_transfer',
    });

    describe('valid bank details', () => {
      it('should not throw for valid bank details with bank_transfer', () => {
        const details = createValidBankDetails();
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).not.toThrow();
      });

      it('should not throw for valid bank details with cheque', () => {
        const details: FundWithdrawalDetails = {
          ...createValidBankDetails(),
          withdrawalMethod: 'cheque',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).not.toThrow();
      });

      it('should not throw for valid bank details with cash', () => {
        const details: FundWithdrawalDetails = {
          ...createValidBankDetails(),
          withdrawalMethod: 'cash',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).not.toThrow();
      });

      it('should not throw when optional purpose is provided', () => {
        const details: FundWithdrawalDetails = {
          ...createValidBankDetails(),
          purpose: 'Monthly expenses',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).not.toThrow();
      });
    });

    describe('missing required fields', () => {
      it('should throw InvalidBankDetailsError when bankAccountNumber is missing', () => {
        const details = {
          ...createValidBankDetails(),
          bankAccountNumber: '',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bankAccountNumber is whitespace only', () => {
        const details = {
          ...createValidBankDetails(),
          bankAccountNumber: '   ',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bankName is missing', () => {
        const details = {
          ...createValidBankDetails(),
          bankName: '',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bankName is whitespace only', () => {
        const details = {
          ...createValidBankDetails(),
          bankName: '   ',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bankCode is missing', () => {
        const details = {
          ...createValidBankDetails(),
          bankCode: '',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when bankCode is whitespace only', () => {
        const details = {
          ...createValidBankDetails(),
          bankCode: '   ',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when beneficiaryName is missing', () => {
        const details = {
          ...createValidBankDetails(),
          beneficiaryName: '',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when beneficiaryName is whitespace only', () => {
        const details = {
          ...createValidBankDetails(),
          beneficiaryName: '   ',
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError when withdrawalMethod is missing', () => {
        const details = {
          ...createValidBankDetails(),
          withdrawalMethod: undefined as any,
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });
    });

    describe('invalid withdrawal method', () => {
      it('should throw InvalidBankDetailsError for invalid withdrawal method', () => {
        const details = {
          ...createValidBankDetails(),
          withdrawalMethod: 'crypto' as any,
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });

      it('should throw InvalidBankDetailsError for empty withdrawal method', () => {
        const details = {
          ...createValidBankDetails(),
          withdrawalMethod: '' as any,
        };
        expect(() =>
          WithdrawValidationService.validateBankDetails(details),
        ).toThrow(InvalidBankDetailsError);
      });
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

      it('should not throw for valid full redemption', () => {
        expect(() =>
          WithdrawValidationService.validateRedemptionQuantity(
            100,
            100,
            'full',
          ),
        ).not.toThrow();
      });

      it('should not throw for partial redemption at boundary', () => {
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

    describe('error messages', () => {
      it('should include quantities in error message when exceeding available', () => {
        try {
          WithdrawValidationService.validateRedemptionQuantity(
            150,
            100,
            'partial',
          );
          fail('Expected InvalidAmountError to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(InvalidAmountError);
          expect((error as InvalidAmountError).message).toContain('150');
          expect((error as InvalidAmountError).message).toContain('100');
        }
      });

      it('should indicate full redemption requirement in error message', () => {
        try {
          WithdrawValidationService.validateRedemptionQuantity(50, 100, 'full');
          fail('Expected InvalidAmountError to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(InvalidAmountError);
          expect((error as InvalidAmountError).message).toContain(
            'Full redemption',
          );
        }
      });
    });
  });

  describe('getRequestTypeDisplayName', () => {
    it('should return correct display name for FUND_WITHDRAWAL', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.FUND_WITHDRAWAL,
        ),
      ).toBe('Fund Withdrawal');
    });

    it('should return correct display name for FUND_DEPOSIT', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.FUND_DEPOSIT,
        ),
      ).toBe('Fund Deposit');
    });

    it('should return correct display name for REQUEST_CANCELLATION', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.REQUEST_CANCELLATION,
        ),
      ).toBe('Request Cancellation');
    });

    it('should return correct display name for INVESTMENT_REDEMPTION', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.INVESTMENT_REDEMPTION,
        ),
      ).toBe('Investment Redemption');
    });

    it('should return correct display name for PORTFOLIO_ASSIGNMENT', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
        ),
      ).toBe('Portfolio Assignment');
    });

    it('should return correct display name for PORTFOLIO_CHANGE', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.PORTFOLIO_CHANGE,
        ),
      ).toBe('Portfolio Change');
    });

    it('should return the type itself for unknown types', () => {
      const unknownType = 'UNKNOWN_TYPE' as AccountRequestType;
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(unknownType),
      ).toBe('UNKNOWN_TYPE');
    });
  });

  describe('getStatusDisplayName', () => {
    it('should return correct display name for DRAFT', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.DRAFT,
        ),
      ).toBe('Draft');
    });

    it('should return correct display name for PENDING_USER_CONFIRMATION', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe('Pending User Confirmation');
    });

    it('should return correct display name for PENDING_APPROVAL', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe('Pending Approval');
    });

    it('should return correct display name for APPROVED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe('Approved');
    });

    it('should return correct display name for REJECTED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.REJECTED,
        ),
      ).toBe('Rejected');
    });

    it('should return correct display name for PROCESSING', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe('Processing');
    });

    it('should return correct display name for COMPLETED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe('Completed');
    });

    it('should return correct display name for CANCELLED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe('Cancelled');
    });

    it('should return correct display name for FAILED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.FAILED,
        ),
      ).toBe('Failed');
    });

    it('should return the status itself for unknown statuses', () => {
      const unknownStatus = 'UNKNOWN_STATUS' as AccountRequestStatus;
      expect(
        WithdrawValidationService.getStatusDisplayName(unknownStatus),
      ).toBe('UNKNOWN_STATUS');
    });
  });
});

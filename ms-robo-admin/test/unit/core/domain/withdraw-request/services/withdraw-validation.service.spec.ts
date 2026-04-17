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
      it('should throw for DRAFT -> APPROVED (skipping approval step)', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for PENDING_APPROVAL -> COMPLETED (skipping processing)', () => {
        expect(() =>
          WithdrawValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(InvalidStatusTransitionError);
      });

      it('should throw for REJECTED -> any status (final state)', () => {
        const targetStatuses = [
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
          AccountRequestStatus.COMPLETED,
        ];

        for (const target of targetStatuses) {
          expect(() =>
            WithdrawValidationService.validateStatusTransition(
              AccountRequestStatus.REJECTED,
              target,
            ),
          ).toThrow(InvalidStatusTransitionError);
        }
      });

      it('should throw for COMPLETED -> any status (final state)', () => {
        const targetStatuses = [
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
          AccountRequestStatus.REJECTED,
        ];

        for (const target of targetStatuses) {
          expect(() =>
            WithdrawValidationService.validateStatusTransition(
              AccountRequestStatus.COMPLETED,
              target,
            ),
          ).toThrow(InvalidStatusTransitionError);
        }
      });

      it('should throw for CANCELLED -> any status (final state)', () => {
        const targetStatuses = [
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ];

        for (const target of targetStatuses) {
          expect(() =>
            WithdrawValidationService.validateStatusTransition(
              AccountRequestStatus.CANCELLED,
              target,
            ),
          ).toThrow(InvalidStatusTransitionError);
        }
      });
    });
  });

  describe('canTransitionTo', () => {
    it('should return true for valid transition', () => {
      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(true);
    });

    it('should return false for invalid transition', () => {
      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);
    });

    it('should return false for transitions from final states', () => {
      expect(
        WithdrawValidationService.canTransitionTo(
          AccountRequestStatus.COMPLETED,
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

    it('should return false for non-final statuses', () => {
      const nonFinalStatuses = [
        AccountRequestStatus.DRAFT,
        AccountRequestStatus.PENDING_APPROVAL,
        AccountRequestStatus.APPROVED,
        AccountRequestStatus.PROCESSING,
      ];

      for (const status of nonFinalStatuses) {
        expect(WithdrawValidationService.isFinalStatus(status)).toBe(false);
      }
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

    it('should return false for final statuses', () => {
      const finalStatuses = [
        AccountRequestStatus.COMPLETED,
        AccountRequestStatus.REJECTED,
        AccountRequestStatus.CANCELLED,
        AccountRequestStatus.FAILED,
      ];

      for (const status of finalStatuses) {
        expect(WithdrawValidationService.canBeCancelled(status)).toBe(false);
      }
    });
  });

  describe('validateAmount', () => {
    it('should accept valid positive Decimal', () => {
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal(100)),
      ).not.toThrow();
    });

    it('should accept valid positive number', () => {
      expect(() => WithdrawValidationService.validateAmount(100)).not.toThrow();
    });

    it('should accept valid positive string', () => {
      expect(() =>
        WithdrawValidationService.validateAmount('100.50'),
      ).not.toThrow();
    });

    it('should throw for zero amount', () => {
      expect(() => WithdrawValidationService.validateAmount(0)).toThrow(
        InvalidAmountError,
      );
      expect(() => WithdrawValidationService.validateAmount(0)).toThrow(
        'Amount must be greater than zero',
      );
    });

    it('should throw for negative amount', () => {
      expect(() => WithdrawValidationService.validateAmount(-100)).toThrow(
        InvalidAmountError,
      );
    });

    it('should throw for invalid string input (Decimal throws error)', () => {
      // Decimal.js throws its own error for invalid input
      expect(() =>
        WithdrawValidationService.validateAmount('not-a-number'),
      ).toThrow();
    });

    it('should accept very small positive amounts', () => {
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal('0.01')),
      ).not.toThrow();
    });

    it('should accept very large amounts', () => {
      expect(() =>
        WithdrawValidationService.validateAmount(new Decimal('999999999.99')),
      ).not.toThrow();
    });
  });

  describe('validateBankDetails', () => {
    const validDetails: FundWithdrawalDetails = {
      bankAccountNumber: '1234567890',
      bankName: 'Test Bank',
      bankCode: 'TESTSG',
      beneficiaryName: 'John Doe',
      withdrawalMethod: 'bank_transfer',
    };

    it('should accept valid bank details', () => {
      expect(() =>
        WithdrawValidationService.validateBankDetails(validDetails),
      ).not.toThrow();
    });

    it('should throw for missing bank account number', () => {
      const details = { ...validDetails, bankAccountNumber: '' };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow(InvalidBankDetailsError);
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow('Bank account number is required');
    });

    it('should throw for whitespace-only bank account number', () => {
      const details = { ...validDetails, bankAccountNumber: '   ' };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow(InvalidBankDetailsError);
    });

    it('should throw for missing bank name', () => {
      const details = { ...validDetails, bankName: '' };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow('Bank name is required');
    });

    it('should throw for missing bank code', () => {
      const details = { ...validDetails, bankCode: '' };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow('Bank code is required');
    });

    it('should throw for missing beneficiary name', () => {
      const details = { ...validDetails, beneficiaryName: '' };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow('Beneficiary name is required');
    });

    it('should throw for missing withdrawal method', () => {
      const details = { ...validDetails, withdrawalMethod: undefined as any };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow('Withdrawal method is required');
    });

    it('should throw for invalid withdrawal method', () => {
      const details = {
        ...validDetails,
        withdrawalMethod: 'wire_transfer' as any,
      };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).toThrow('Invalid withdrawal method');
    });

    it('should accept cheque as withdrawal method', () => {
      const details: FundWithdrawalDetails = {
        ...validDetails,
        withdrawalMethod: 'cheque',
      };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).not.toThrow();
    });

    it('should accept cash as withdrawal method', () => {
      const details: FundWithdrawalDetails = {
        ...validDetails,
        withdrawalMethod: 'cash',
      };
      expect(() =>
        WithdrawValidationService.validateBankDetails(details),
      ).not.toThrow();
    });
  });

  describe('validateRedemptionQuantity', () => {
    it('should accept valid partial redemption', () => {
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(
          50,
          100,
          'partial',
        ),
      ).not.toThrow();
    });

    it('should accept valid full redemption', () => {
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(100, 100, 'full'),
      ).not.toThrow();
    });

    it('should throw for zero quantity', () => {
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(0, 100, 'partial'),
      ).toThrow(InvalidAmountError);
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(0, 100, 'partial'),
      ).toThrow('Quantity must be greater than zero');
    });

    it('should throw for negative quantity', () => {
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(
          -10,
          100,
          'partial',
        ),
      ).toThrow(InvalidAmountError);
    });

    it('should throw when requested exceeds available', () => {
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(
          150,
          100,
          'partial',
        ),
      ).toThrow(InvalidAmountError);
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(
          150,
          100,
          'partial',
        ),
      ).toThrow('exceeds available');
    });

    it('should throw for full redemption with partial quantity', () => {
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(50, 100, 'full'),
      ).toThrow(InvalidAmountError);
      expect(() =>
        WithdrawValidationService.validateRedemptionQuantity(50, 100, 'full'),
      ).toThrow('Full redemption must include entire holding quantity');
    });
  });

  describe('getRequestTypeDisplayName', () => {
    it('should return display name for FUND_WITHDRAWAL', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.FUND_WITHDRAWAL,
        ),
      ).toBe('Fund Withdrawal');
    });

    it('should return display name for FUND_DEPOSIT', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.FUND_DEPOSIT,
        ),
      ).toBe('Fund Deposit');
    });

    it('should return display name for INVESTMENT_REDEMPTION', () => {
      expect(
        WithdrawValidationService.getRequestTypeDisplayName(
          AccountRequestType.INVESTMENT_REDEMPTION,
        ),
      ).toBe('Investment Redemption');
    });
  });

  describe('getStatusDisplayName', () => {
    it('should return display name for PENDING_APPROVAL', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe('Pending Approval');
    });

    it('should return display name for COMPLETED', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe('Completed');
    });

    it('should return display name for PROCESSING', () => {
      expect(
        WithdrawValidationService.getStatusDisplayName(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe('Processing');
    });
  });
});

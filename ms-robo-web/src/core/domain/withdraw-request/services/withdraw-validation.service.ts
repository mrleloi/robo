import { Decimal } from 'decimal.js';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  StatusTransitionsMap,
  createRequestValidationMethods,
  validatePositiveAmount,
} from '@core/domain/shared/services';
import {
  InvalidStatusTransitionError,
  InvalidAmountError,
  InvalidBankDetailsError,
} from '../errors';
import type { FundWithdrawalDetails } from '@persistence/entities/account/account-request.entity';

export const WITHDRAW_TRANSITIONS: StatusTransitionsMap = {
  [AccountRequestStatus.DRAFT]: [
    AccountRequestStatus.PENDING_APPROVAL,
    AccountRequestStatus.CANCELLED,
  ],
  [AccountRequestStatus.PENDING_USER_CONFIRMATION]: [
    AccountRequestStatus.APPROVED,
    AccountRequestStatus.CANCELLED,
  ],
  [AccountRequestStatus.PENDING_APPROVAL]: [
    AccountRequestStatus.APPROVED,
    AccountRequestStatus.REJECTED,
    AccountRequestStatus.CANCELLED,
  ],
  [AccountRequestStatus.APPROVED]: [AccountRequestStatus.PROCESSING],
  [AccountRequestStatus.PROCESSING]: [
    AccountRequestStatus.COMPLETED,
    AccountRequestStatus.FAILED,
  ],
  [AccountRequestStatus.REJECTED]: [],
  [AccountRequestStatus.COMPLETED]: [],
  [AccountRequestStatus.CANCELLED]: [],
  [AccountRequestStatus.FAILED]: [],
};

export const WITHDRAW_CANCELLABLE_STATUSES: AccountRequestStatus[] = [
  AccountRequestStatus.DRAFT,
  AccountRequestStatus.PENDING_APPROVAL,
];

const VALID_WITHDRAWAL_METHODS = ['bank_transfer', 'cheque', 'cash'] as const;

const REQUEST_TYPE_DISPLAY_NAMES: Record<AccountRequestType, string> = {
  [AccountRequestType.FUND_WITHDRAWAL]: 'Fund Withdrawal',
  [AccountRequestType.FUND_DEPOSIT]: 'Fund Deposit',
  [AccountRequestType.REQUEST_CANCELLATION]: 'Request Cancellation',
  [AccountRequestType.INVESTMENT_REDEMPTION]: 'Investment Redemption',
  [AccountRequestType.PORTFOLIO_ASSIGNMENT]: 'Portfolio Assignment',
  [AccountRequestType.PORTFOLIO_CHANGE]: 'Portfolio Change',
};

const baseValidation = createRequestValidationMethods({
  transitions: WITHDRAW_TRANSITIONS,
  cancellableStatuses: WITHDRAW_CANCELLABLE_STATUSES,
  errorFactory: (current, target) =>
    new InvalidStatusTransitionError(current, target),
});

export class WithdrawValidationService {
  static readonly validateStatusTransition =
    baseValidation.validateStatusTransition;
  static readonly canTransitionTo = baseValidation.canTransitionTo;
  static readonly isFinalStatus = baseValidation.isFinalStatus;
  static readonly canBeCancelled = baseValidation.canBeCancelled;
  static readonly getStatusDisplayName = baseValidation.getStatusDisplayName;

  static validateAmount(amount: Decimal | number | string): void {
    validatePositiveAmount(amount, (msg) => new InvalidAmountError(msg));
  }

  static validateBankDetails(details: FundWithdrawalDetails): void {
    if (!details.bankAccountNumber?.trim()) {
      throw new InvalidBankDetailsError('Bank account number is required');
    }

    if (!details.bankName?.trim()) {
      throw new InvalidBankDetailsError('Bank name is required');
    }

    if (!details.bankCode?.trim()) {
      throw new InvalidBankDetailsError('Bank code is required');
    }

    if (!details.beneficiaryName?.trim()) {
      throw new InvalidBankDetailsError('Beneficiary name is required');
    }

    if (!details.withdrawalMethod) {
      throw new InvalidBankDetailsError('Withdrawal method is required');
    }

    if (!VALID_WITHDRAWAL_METHODS.includes(details.withdrawalMethod)) {
      throw new InvalidBankDetailsError(
        `Invalid withdrawal method. Must be one of: ${VALID_WITHDRAWAL_METHODS.join(', ')}`,
      );
    }
  }

  static validateRedemptionQuantity(
    requestedQuantity: number,
    availableQuantity: number,
    redemptionType: 'full' | 'partial',
  ): void {
    if (requestedQuantity <= 0) {
      throw new InvalidAmountError('Quantity must be greater than zero');
    }

    if (requestedQuantity > availableQuantity) {
      throw new InvalidAmountError(
        `Requested quantity (${requestedQuantity}) exceeds available quantity (${availableQuantity})`,
      );
    }

    if (redemptionType === 'full' && requestedQuantity !== availableQuantity) {
      throw new InvalidAmountError(
        'Full redemption must include entire holding quantity',
      );
    }
  }

  static getRequestTypeDisplayName(type: AccountRequestType): string {
    return REQUEST_TYPE_DISPLAY_NAMES[type] ?? type;
  }
}

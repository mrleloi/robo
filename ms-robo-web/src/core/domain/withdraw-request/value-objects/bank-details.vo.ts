import { ValueObject } from '@core/domain/shared';
import { InvalidBankDetailsError } from '../errors';

type WithdrawalMethod = 'bank_transfer' | 'cheque' | 'cash';

interface BankDetailsProps {
  bankAccountNumber: string;
  bankName: string;
  bankCode: string;
  beneficiaryName: string;
  withdrawalMethod: WithdrawalMethod;
  purpose?: string;
}

const VALID_WITHDRAWAL_METHODS: WithdrawalMethod[] = [
  'bank_transfer',
  'cheque',
  'cash',
];

/**
 * Bank Details Value Object
 *
 * Represents validated bank details for fund withdrawals.
 */
export class BankDetails extends ValueObject<BankDetailsProps> {
  private constructor(props: BankDetailsProps) {
    super(props);
  }

  get bankAccountNumber(): string {
    return this.props.bankAccountNumber;
  }

  get bankName(): string {
    return this.props.bankName;
  }

  get bankCode(): string {
    return this.props.bankCode;
  }

  get beneficiaryName(): string {
    return this.props.beneficiaryName;
  }

  get withdrawalMethod(): WithdrawalMethod {
    return this.props.withdrawalMethod;
  }

  get purpose(): string | undefined {
    return this.props.purpose;
  }

  /**
   * Create validated BankDetails
   */
  static create(props: {
    bankAccountNumber: string;
    bankName: string;
    bankCode: string;
    beneficiaryName: string;
    withdrawalMethod: string;
    purpose?: string;
  }): BankDetails {
    if (!props.bankAccountNumber?.trim()) {
      throw new InvalidBankDetailsError('Bank account number is required');
    }

    if (!props.bankName?.trim()) {
      throw new InvalidBankDetailsError('Bank name is required');
    }

    if (!props.bankCode?.trim()) {
      throw new InvalidBankDetailsError('Bank code is required');
    }

    if (!props.beneficiaryName?.trim()) {
      throw new InvalidBankDetailsError('Beneficiary name is required');
    }

    if (!props.withdrawalMethod) {
      throw new InvalidBankDetailsError('Withdrawal method is required');
    }

    if (
      !VALID_WITHDRAWAL_METHODS.includes(
        props.withdrawalMethod as WithdrawalMethod,
      )
    ) {
      throw new InvalidBankDetailsError(
        `Invalid withdrawal method. Must be one of: ${VALID_WITHDRAWAL_METHODS.join(', ')}`,
      );
    }

    return new BankDetails({
      bankAccountNumber: props.bankAccountNumber.trim(),
      bankName: props.bankName.trim(),
      bankCode: props.bankCode.trim(),
      beneficiaryName: props.beneficiaryName.trim(),
      withdrawalMethod: props.withdrawalMethod as WithdrawalMethod,
      purpose: props.purpose?.trim(),
    });
  }

  /**
   * Convert to plain object for persistence
   */
  toPlainObject(): Record<string, any> {
    return {
      bankAccountNumber: this.bankAccountNumber,
      bankName: this.bankName,
      bankCode: this.bankCode,
      beneficiaryName: this.beneficiaryName,
      withdrawalMethod: this.withdrawalMethod,
      purpose: this.purpose,
    };
  }
}

import { Decimal } from 'decimal.js';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  BaseRequestValidationService,
  createValidationFacade,
} from '@core/domain/shared/services/base-request-validation.service';
import {
  InvalidFundingAmountError,
  InvalidAttachmentTypeError,
  AttachmentRequiredError,
  AttachmentTooLargeError,
  InvalidFundingStatusTransitionError,
} from '../errors';

const ALLOWED_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/heic',
  'image/heif',
  'application/pdf',
] as const;

const ALLOWED_EXTENSIONS = ['jpeg', 'jpg', 'png', 'heic', 'pdf'];

const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024;

const VALID_TRANSITIONS: Record<AccountRequestStatus, AccountRequestStatus[]> =
  {
    [AccountRequestStatus.DRAFT]: [],
    [AccountRequestStatus.PENDING_USER_CONFIRMATION]: [],
    [AccountRequestStatus.PENDING_APPROVAL]: [
      AccountRequestStatus.APPROVED,
      AccountRequestStatus.REJECTED,
    ],
    [AccountRequestStatus.APPROVED]: [AccountRequestStatus.COMPLETED],
    [AccountRequestStatus.PROCESSING]: [
      AccountRequestStatus.COMPLETED,
      AccountRequestStatus.FAILED,
    ],
    [AccountRequestStatus.REJECTED]: [],
    [AccountRequestStatus.COMPLETED]: [],
    [AccountRequestStatus.CANCELLED]: [],
    [AccountRequestStatus.FAILED]: [],
  };

const CANCELLABLE_STATUSES: AccountRequestStatus[] = [
  AccountRequestStatus.DRAFT,
  AccountRequestStatus.PENDING_APPROVAL,
];

class FundingValidationServiceInstance extends BaseRequestValidationService {
  protected readonly validTransitions = VALID_TRANSITIONS;
  protected readonly cancellableStatuses = CANCELLABLE_STATUSES;

  protected createInvalidTransitionError(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ) {
    return new InvalidFundingStatusTransitionError(currentStatus, targetStatus);
  }
}

const facade = createValidationFacade(new FundingValidationServiceInstance());

export class FundingValidationService {
  static readonly validateStatusTransition = facade.validateStatusTransition;
  static readonly canTransitionTo = facade.canTransitionTo;
  static readonly isFinalStatus = facade.isFinalStatus;
  static readonly getStatusDisplayName = facade.getStatusDisplayName;

  static validateAmount(amount: Decimal | number | string): void {
    const decimalAmount =
      amount instanceof Decimal ? amount : new Decimal(amount);

    if (decimalAmount.isNaN()) {
      throw new InvalidFundingAmountError('Amount is not a valid number');
    }

    if (decimalAmount.isNegative() || decimalAmount.isZero()) {
      throw new InvalidFundingAmountError('Amount must be greater than zero');
    }
  }

  static validateAttachment(
    file: Express.Multer.File | undefined,
    maxFileSize: number = DEFAULT_MAX_FILE_SIZE,
  ): void {
    if (!file) {
      throw new AttachmentRequiredError();
    }

    if (!ALLOWED_ATTACHMENT_TYPES.includes(file.mimetype as any)) {
      throw new InvalidAttachmentTypeError(ALLOWED_EXTENSIONS);
    }

    if (file.size > maxFileSize) {
      throw new AttachmentTooLargeError(maxFileSize);
    }
  }

  static isAllowedFileType(mimeType: string): boolean {
    return ALLOWED_ATTACHMENT_TYPES.includes(mimeType as any);
  }

  static getAllowedExtensions(): string[] {
    return [...ALLOWED_EXTENSIONS];
  }
}

import { Decimal } from 'decimal.js';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  StatusTransitionsMap,
  createRequestValidationMethods,
  validatePositiveAmount,
} from '@core/domain/shared/services';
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

const FUNDING_TRANSITIONS: StatusTransitionsMap = {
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

const baseValidation = createRequestValidationMethods({
  transitions: FUNDING_TRANSITIONS,
  cancellableStatuses: CANCELLABLE_STATUSES,
  errorFactory: (current, target) =>
    new InvalidFundingStatusTransitionError(current, target),
});

export class FundingValidationService {
  static readonly validateStatusTransition =
    baseValidation.validateStatusTransition;
  static readonly canTransitionTo = baseValidation.canTransitionTo;
  static readonly isFinalStatus = baseValidation.isFinalStatus;
  static readonly getStatusDisplayName = baseValidation.getStatusDisplayName;

  static validateAmount(amount: Decimal | number | string): void {
    validatePositiveAmount(amount, (msg) => new InvalidFundingAmountError(msg));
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

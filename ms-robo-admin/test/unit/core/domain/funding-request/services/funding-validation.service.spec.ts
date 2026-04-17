import { Decimal } from 'decimal.js';
import { FundingValidationService } from '@core/domain/funding-request/services/funding-validation.service';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  InvalidFundingAmountError,
  InvalidAttachmentTypeError,
  AttachmentRequiredError,
  AttachmentTooLargeError,
  InvalidFundingStatusTransitionError,
} from '@core/domain/funding-request/errors';

describe('FundingValidationService', () => {
  describe('validateAmount', () => {
    it('should not throw for valid positive amounts', () => {
      expect(() => FundingValidationService.validateAmount(100)).not.toThrow();
      expect(() => FundingValidationService.validateAmount(1000)).not.toThrow();
      expect(() =>
        FundingValidationService.validateAmount(500000),
      ).not.toThrow();
      expect(() =>
        FundingValidationService.validateAmount(new Decimal(10000)),
      ).not.toThrow();
      expect(() =>
        FundingValidationService.validateAmount('5000'),
      ).not.toThrow();
    });

    it('should throw InvalidFundingAmountError for zero', () => {
      expect(() => FundingValidationService.validateAmount(0)).toThrow(
        InvalidFundingAmountError,
      );
      expect(() =>
        FundingValidationService.validateAmount(new Decimal(0)),
      ).toThrow(InvalidFundingAmountError);
    });

    it('should throw InvalidFundingAmountError for negative amounts', () => {
      expect(() => FundingValidationService.validateAmount(-100)).toThrow(
        InvalidFundingAmountError,
      );
      expect(() =>
        FundingValidationService.validateAmount(new Decimal(-500)),
      ).toThrow(InvalidFundingAmountError);
    });

    it('should throw for invalid string amount', () => {
      // Decimal.js throws its own error for invalid strings
      expect(() =>
        FundingValidationService.validateAmount('invalid'),
      ).toThrow();
    });
  });

  describe('validateAttachment', () => {
    const createMockFile = (
      mimeType: string,
      size: number,
    ): Express.Multer.File => ({
      fieldname: 'proofOfTransfer',
      originalname: 'proof.pdf',
      encoding: '7bit',
      mimetype: mimeType,
      size,
      buffer: Buffer.alloc(size),
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    });

    describe('valid file types', () => {
      it('should not throw for valid JPEG file', () => {
        const file = createMockFile('image/jpeg', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });

      it('should not throw for valid JPG file', () => {
        const file = createMockFile('image/jpg', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });

      it('should not throw for valid PNG file', () => {
        const file = createMockFile('image/png', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });

      it('should not throw for valid PDF file', () => {
        const file = createMockFile('application/pdf', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });

      it('should not throw for valid HEIC file', () => {
        const file = createMockFile('image/heic', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });

      it('should not throw for valid HEIF file', () => {
        const file = createMockFile('image/heif', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });
    });

    describe('invalid file types', () => {
      it('should throw InvalidAttachmentTypeError for unsupported file types', () => {
        const exeFile = createMockFile('application/exe', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(exeFile),
        ).toThrow(InvalidAttachmentTypeError);

        const txtFile = createMockFile('text/plain', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(txtFile),
        ).toThrow(InvalidAttachmentTypeError);

        const docFile = createMockFile('application/msword', 1024);
        expect(() =>
          FundingValidationService.validateAttachment(docFile),
        ).toThrow(InvalidAttachmentTypeError);
      });
    });

    describe('file size validation', () => {
      it('should not throw for files within size limit', () => {
        const file = createMockFile('image/jpeg', 5 * 1024 * 1024); // 5MB
        expect(() =>
          FundingValidationService.validateAttachment(file),
        ).not.toThrow();
      });

      it('should throw AttachmentTooLargeError for files exceeding 10MB', () => {
        const file = createMockFile('image/jpeg', 11 * 1024 * 1024); // 11MB
        expect(() => FundingValidationService.validateAttachment(file)).toThrow(
          AttachmentTooLargeError,
        );
      });

      it('should throw AttachmentTooLargeError for files exceeding custom max size', () => {
        const file = createMockFile('image/jpeg', 6 * 1024 * 1024); // 6MB
        const maxSize = 5 * 1024 * 1024; // 5MB limit
        expect(() =>
          FundingValidationService.validateAttachment(file, maxSize),
        ).toThrow(AttachmentTooLargeError);
      });
    });

    describe('required attachment', () => {
      it('should throw AttachmentRequiredError when file is undefined', () => {
        expect(() =>
          FundingValidationService.validateAttachment(undefined),
        ).toThrow(AttachmentRequiredError);
      });
    });
  });

  describe('validateStatusTransition', () => {
    describe('valid transitions', () => {
      it('should allow PENDING_APPROVAL -> APPROVED', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> REJECTED', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.REJECTED,
          ),
        ).not.toThrow();
      });

      it('should allow APPROVED -> COMPLETED', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.APPROVED,
            AccountRequestStatus.COMPLETED,
          ),
        ).not.toThrow();
      });

      it('should allow PROCESSING -> COMPLETED', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.PROCESSING,
            AccountRequestStatus.COMPLETED,
          ),
        ).not.toThrow();
      });

      it('should allow PROCESSING -> FAILED', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.PROCESSING,
            AccountRequestStatus.FAILED,
          ),
        ).not.toThrow();
      });
    });

    describe('invalid transitions', () => {
      it('should throw for PENDING_APPROVAL -> COMPLETED (skip APPROVED)', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(InvalidFundingStatusTransitionError);
      });

      it('should throw for REJECTED -> APPROVED', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.REJECTED,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(InvalidFundingStatusTransitionError);
      });

      it('should throw for COMPLETED -> any status', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.COMPLETED,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(InvalidFundingStatusTransitionError);

        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.COMPLETED,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).toThrow(InvalidFundingStatusTransitionError);
      });

      it('should throw for CANCELLED -> any status', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.CANCELLED,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).toThrow(InvalidFundingStatusTransitionError);
      });

      it('should throw for FAILED -> any status', () => {
        expect(() =>
          FundingValidationService.validateStatusTransition(
            AccountRequestStatus.FAILED,
            AccountRequestStatus.PROCESSING,
          ),
        ).toThrow(InvalidFundingStatusTransitionError);
      });
    });
  });

  describe('canTransitionTo', () => {
    it('should return true for valid transitions', () => {
      expect(
        FundingValidationService.canTransitionTo(
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(true);

      expect(
        FundingValidationService.canTransitionTo(
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.REJECTED,
        ),
      ).toBe(true);
    });

    it('should return false for invalid transitions', () => {
      expect(
        FundingValidationService.canTransitionTo(
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);

      expect(
        FundingValidationService.canTransitionTo(
          AccountRequestStatus.COMPLETED,
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);
    });
  });

  describe('isFinalStatus', () => {
    it('should return true for COMPLETED', () => {
      expect(
        FundingValidationService.isFinalStatus(AccountRequestStatus.COMPLETED),
      ).toBe(true);
    });

    it('should return true for REJECTED', () => {
      expect(
        FundingValidationService.isFinalStatus(AccountRequestStatus.REJECTED),
      ).toBe(true);
    });

    it('should return true for CANCELLED', () => {
      expect(
        FundingValidationService.isFinalStatus(AccountRequestStatus.CANCELLED),
      ).toBe(true);
    });

    it('should return true for FAILED', () => {
      expect(
        FundingValidationService.isFinalStatus(AccountRequestStatus.FAILED),
      ).toBe(true);
    });

    it('should return false for PENDING_APPROVAL', () => {
      expect(
        FundingValidationService.isFinalStatus(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(false);
    });

    it('should return false for APPROVED', () => {
      expect(
        FundingValidationService.isFinalStatus(AccountRequestStatus.APPROVED),
      ).toBe(false);
    });

    it('should return false for PROCESSING', () => {
      expect(
        FundingValidationService.isFinalStatus(AccountRequestStatus.PROCESSING),
      ).toBe(false);
    });
  });

  describe('isAllowedFileType', () => {
    it('should return true for allowed MIME types', () => {
      expect(FundingValidationService.isAllowedFileType('image/jpeg')).toBe(
        true,
      );
      expect(FundingValidationService.isAllowedFileType('image/png')).toBe(
        true,
      );
      expect(
        FundingValidationService.isAllowedFileType('application/pdf'),
      ).toBe(true);
      expect(FundingValidationService.isAllowedFileType('image/heic')).toBe(
        true,
      );
    });

    it('should return false for disallowed MIME types', () => {
      expect(FundingValidationService.isAllowedFileType('text/plain')).toBe(
        false,
      );
      expect(
        FundingValidationService.isAllowedFileType('application/exe'),
      ).toBe(false);
    });
  });

  describe('getAllowedExtensions', () => {
    it('should return array containing jpeg, jpg, png, heic, pdf', () => {
      const extensions = FundingValidationService.getAllowedExtensions();
      expect(extensions).toContain('jpeg');
      expect(extensions).toContain('jpg');
      expect(extensions).toContain('png');
      expect(extensions).toContain('heic');
      expect(extensions).toContain('pdf');
    });

    it('should return a new array each time (immutable)', () => {
      const ext1 = FundingValidationService.getAllowedExtensions();
      const ext2 = FundingValidationService.getAllowedExtensions();
      expect(ext1).not.toBe(ext2);
      expect(ext1).toEqual(ext2);
    });
  });

  describe('getStatusDisplayName', () => {
    it('should return Draft for DRAFT', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.DRAFT,
        ),
      ).toBe('Draft');
    });

    it('should return Pending Approval for PENDING_APPROVAL', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe('Pending Approval');
    });

    it('should return Approved for APPROVED', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe('Approved');
    });

    it('should return Rejected for REJECTED', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.REJECTED,
        ),
      ).toBe('Rejected');
    });

    it('should return Completed for COMPLETED', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe('Completed');
    });

    it('should return Cancelled for CANCELLED', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe('Cancelled');
    });

    it('should return Processing for PROCESSING', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe('Processing');
    });

    it('should return Failed for FAILED', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.FAILED,
        ),
      ).toBe('Failed');
    });

    it('should return Pending User Confirmation for PENDING_USER_CONFIRMATION', () => {
      expect(
        FundingValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe('Pending User Confirmation');
    });
  });
});

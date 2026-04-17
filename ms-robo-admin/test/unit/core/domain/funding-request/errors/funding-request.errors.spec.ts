import {
  FundingRequestNotFoundError,
  InvalidFundingAmountError,
  InvalidAttachmentTypeError,
  AttachmentRequiredError,
  AttachmentTooLargeError,
  InvalidFundingStatusTransitionError,
  DuplicatePendingFundingRequestError,
  FundingRequestNotApprovableError,
  FundingRequestNotRejectableError,
  AccountNotFoundForFundingError,
  UnauthorizedFundingAccessError,
} from '@core/domain/funding-request/errors/funding-request.errors';
import { DomainException } from '@shared/exceptions';

describe('Funding Request Errors', () => {
  describe('FundingRequestNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new FundingRequestNotFoundError('FR001');
      expect(error.message).toBe(
        "Funding request with identifier 'FR001' not found",
      );
      expect(error.code).toBe('FUNDING_REQUEST_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error without identifier', () => {
      const error = new FundingRequestNotFoundError();
      expect(error.message).toBe('Funding request not found');
    });
  });

  describe('InvalidFundingAmountError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidFundingAmountError('Amount is too small');
      expect(error.message).toBe('Amount is too small');
      expect(error.code).toBe('INVALID_FUNDING_AMOUNT');
    });

    it('should create error with default message', () => {
      const error = new InvalidFundingAmountError();
      expect(error.message).toBe('Amount must be a positive number');
    });
  });

  describe('InvalidAttachmentTypeError', () => {
    it('should create error with allowed types', () => {
      const error = new InvalidAttachmentTypeError(['pdf', 'jpg', 'png']);
      expect(error.message).toBe(
        'Invalid attachment type. Allowed types: pdf, jpg, png',
      );
      expect(error.code).toBe('INVALID_ATTACHMENT_TYPE');
    });

    it('should create error without allowed types', () => {
      const error = new InvalidAttachmentTypeError();
      expect(error.message).toBe('Invalid attachment type');
    });
  });

  describe('AttachmentRequiredError', () => {
    it('should create error with default message', () => {
      const error = new AttachmentRequiredError();
      expect(error.message).toBe('Proof of transfer attachment is required');
      expect(error.code).toBe('ATTACHMENT_REQUIRED');
    });
  });

  describe('AttachmentTooLargeError', () => {
    it('should create error with max size', () => {
      const error = new AttachmentTooLargeError(5 * 1024 * 1024); // 5MB
      expect(error.message).toBe('Attachment exceeds maximum size of 5MB');
      expect(error.code).toBe('ATTACHMENT_TOO_LARGE');
    });

    it('should create error without max size', () => {
      const error = new AttachmentTooLargeError();
      expect(error.message).toBe('Attachment exceeds maximum allowed size');
    });
  });

  describe('InvalidFundingStatusTransitionError', () => {
    it('should create error with status transition', () => {
      const error = new InvalidFundingStatusTransitionError(
        'pending',
        'completed',
      );
      expect(error.message).toBe(
        "Cannot transition funding request from 'pending' to 'completed'",
      );
      expect(error.code).toBe('INVALID_FUNDING_STATUS_TRANSITION');
    });
  });

  describe('DuplicatePendingFundingRequestError', () => {
    it('should create error with account ID', () => {
      const error = new DuplicatePendingFundingRequestError('ACC001');
      expect(error.message).toBe(
        "Account 'ACC001' already has a pending funding request",
      );
      expect(error.code).toBe('DUPLICATE_PENDING_FUNDING_REQUEST');
    });
  });

  describe('FundingRequestNotApprovableError', () => {
    it('should create error with status', () => {
      const error = new FundingRequestNotApprovableError('rejected');
      expect(error.message).toBe(
        "Funding request with status 'rejected' cannot be approved",
      );
      expect(error.code).toBe('FUNDING_REQUEST_NOT_APPROVABLE');
    });
  });

  describe('FundingRequestNotRejectableError', () => {
    it('should create error with status', () => {
      const error = new FundingRequestNotRejectableError('approved');
      expect(error.message).toBe(
        "Funding request with status 'approved' cannot be rejected",
      );
      expect(error.code).toBe('FUNDING_REQUEST_NOT_REJECTABLE');
    });
  });

  describe('AccountNotFoundForFundingError', () => {
    it('should create error with account ID', () => {
      const error = new AccountNotFoundForFundingError('ACC001');
      expect(error.message).toBe("Account with id 'ACC001' not found");
      expect(error.code).toBe('ACCOUNT_NOT_FOUND');
    });
  });

  describe('UnauthorizedFundingAccessError', () => {
    it('should create error with default message', () => {
      const error = new UnauthorizedFundingAccessError();
      expect(error.message).toBe(
        'You are not authorized to access this funding request',
      );
      expect(error.code).toBe('UNAUTHORIZED_FUNDING_ACCESS');
    });
  });
});

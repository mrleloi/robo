import {
  PortfolioRequestNotFoundError,
  PortfolioNotFoundError,
  PortfolioRequestSubmissionNotFoundError,
  PortfolioRequestAccountNotFoundError,
  PortfolioRequestUserNotFoundError,
  PortfolioRequestInvalidStatusTransitionError,
  DuplicatePendingRequestError,
  UnauthorizedConfirmationError,
  UnauthorizedApprovalError,
  RequestAlreadyConfirmedError,
  RequestAlreadyProcessedError,
  RequestExpiredError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
  InvalidRiskProfileError,
  PortfolioMismatchError,
  NoPortfolioChangeRequiredError,
  MissingSubmissionError,
  ConfirmationRequiredError,
} from '@core/domain/portfolio-request/errors/portfolio-request.errors';
import { DomainException } from '@shared/exceptions';

describe('Portfolio Request Errors', () => {
  describe('PortfolioRequestNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new PortfolioRequestNotFoundError('REQ001');
      expect(error.message).toBe(
        "Portfolio request with identifier 'REQ001' not found",
      );
      expect(error.code).toBe('PORTFOLIO_REQUEST_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error without identifier', () => {
      const error = new PortfolioRequestNotFoundError();
      expect(error.message).toBe('Portfolio request not found');
    });
  });

  describe('PortfolioNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new PortfolioNotFoundError('PORT001');
      expect(error.message).toBe(
        "Portfolio with identifier 'PORT001' not found",
      );
      expect(error.code).toBe('PORTFOLIO_NOT_FOUND');
    });

    it('should create error without identifier', () => {
      const error = new PortfolioNotFoundError();
      expect(error.message).toBe('Portfolio not found');
    });
  });

  describe('PortfolioRequestSubmissionNotFoundError', () => {
    it('should create error with submission ID', () => {
      const error = new PortfolioRequestSubmissionNotFoundError('SUB001');
      expect(error.message).toBe(
        "Questionnaire submission with id 'SUB001' not found",
      );
      expect(error.code).toBe('SUBMISSION_NOT_FOUND');
    });
  });

  describe('PortfolioRequestAccountNotFoundError', () => {
    it('should create error with account ID', () => {
      const error = new PortfolioRequestAccountNotFoundError('ACC001');
      expect(error.message).toBe("Account with id 'ACC001' not found");
      expect(error.code).toBe('ACCOUNT_NOT_FOUND');
    });
  });

  describe('PortfolioRequestUserNotFoundError', () => {
    it('should create error with user ID', () => {
      const error = new PortfolioRequestUserNotFoundError(123);
      expect(error.message).toBe("User with id '123' not found");
      expect(error.code).toBe('USER_NOT_FOUND');
    });
  });

  describe('PortfolioRequestInvalidStatusTransitionError', () => {
    it('should create error with status transition', () => {
      const error = new PortfolioRequestInvalidStatusTransitionError(
        'pending',
        'completed',
      );
      expect(error.message).toBe(
        "Cannot transition from 'pending' to 'completed'",
      );
      expect(error.code).toBe('INVALID_STATUS_TRANSITION');
    });
  });

  describe('DuplicatePendingRequestError', () => {
    it('should create error with account ID and request type', () => {
      const error = new DuplicatePendingRequestError('ACC001', 'portfolio');
      expect(error.message).toBe(
        "Account 'ACC001' already has a pending portfolio request",
      );
      expect(error.code).toBe('DUPLICATE_PENDING_REQUEST');
    });
  });

  describe('UnauthorizedConfirmationError', () => {
    it('should create error with default message', () => {
      const error = new UnauthorizedConfirmationError();
      expect(error.message).toBe(
        'You are not authorized to confirm this request',
      );
      expect(error.code).toBe('UNAUTHORIZED_CONFIRMATION');
    });
  });

  describe('UnauthorizedApprovalError', () => {
    it('should create error with default message', () => {
      const error = new UnauthorizedApprovalError();
      expect(error.message).toBe(
        'You are not authorized to approve this request',
      );
      expect(error.code).toBe('UNAUTHORIZED_APPROVAL');
    });
  });

  describe('RequestAlreadyConfirmedError', () => {
    it('should create error with request ID', () => {
      const error = new RequestAlreadyConfirmedError('REQ001');
      expect(error.message).toBe("Request 'REQ001' has already been confirmed");
      expect(error.code).toBe('REQUEST_ALREADY_CONFIRMED');
    });
  });

  describe('RequestAlreadyProcessedError', () => {
    it('should create error with request ID', () => {
      const error = new RequestAlreadyProcessedError('REQ001');
      expect(error.message).toBe("Request 'REQ001' has already been processed");
      expect(error.code).toBe('REQUEST_ALREADY_PROCESSED');
    });
  });

  describe('RequestExpiredError', () => {
    it('should create error with request ID', () => {
      const error = new RequestExpiredError('REQ001');
      expect(error.message).toBe("Request 'REQ001' has expired");
      expect(error.code).toBe('REQUEST_EXPIRED');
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

  describe('InvalidRiskProfileError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidRiskProfileError('Risk profile is missing');
      expect(error.message).toBe('Risk profile is missing');
      expect(error.code).toBe('INVALID_RISK_PROFILE');
    });

    it('should create error with default message', () => {
      const error = new InvalidRiskProfileError();
      expect(error.message).toBe('Invalid risk profile data');
    });
  });

  describe('PortfolioMismatchError', () => {
    it('should create error with risk levels', () => {
      const error = new PortfolioMismatchError('conservative', 'aggressive');
      expect(error.message).toBe(
        "Suggested risk level 'conservative' does not match portfolio risk level 'aggressive'",
      );
      expect(error.code).toBe('PORTFOLIO_MISMATCH');
    });
  });

  describe('NoPortfolioChangeRequiredError', () => {
    it('should create error with default message', () => {
      const error = new NoPortfolioChangeRequiredError();
      expect(error.message).toBe(
        'Current portfolio matches suggested portfolio, no change required',
      );
      expect(error.code).toBe('NO_PORTFOLIO_CHANGE_REQUIRED');
    });
  });

  describe('MissingSubmissionError', () => {
    it('should create error with default message', () => {
      const error = new MissingSubmissionError();
      expect(error.message).toBe(
        'A questionnaire submission is required for portfolio assignment',
      );
      expect(error.code).toBe('MISSING_SUBMISSION');
    });
  });

  describe('ConfirmationRequiredError', () => {
    it('should create error with request ID', () => {
      const error = new ConfirmationRequiredError('REQ001');
      expect(error.message).toBe(
        "Request 'REQ001' requires user confirmation before processing",
      );
      expect(error.code).toBe('CONFIRMATION_REQUIRED');
    });
  });
});

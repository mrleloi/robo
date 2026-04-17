import {
  QuestionNotFoundError,
  SubmissionNotFoundError,
  InvalidAnswerError,
  MissingRequiredAnswerError,
  UnauthorizedSubmissionAccessError,
  InvalidQuestionGoalError,
  DuplicateQuestionNameError,
  UserHasNoClientError,
  UserHasNoAccountError,
  MaxApprovedPortfoliosReachedError,
  AccountNotFoundError,
  UnauthorizedAccountAccessError,
  NoDefaultAccountGroupError,
  NoAgentForCompanyError,
  MaxAccountsPerUserError,
  DuplicateRiskLevelError,
  InconsistentProfileSelectionError,
} from '@core/domain/questionnaire/errors/questionnaire.errors';
import { DomainException } from '@shared/exceptions';

describe('Questionnaire Errors', () => {
  describe('QuestionNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new QuestionNotFoundError('Q001');
      expect(error.message).toBe("Question with identifier 'Q001' not found");
      expect(error.code).toBe('QUESTION_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error with numeric identifier', () => {
      const error = new QuestionNotFoundError(123);
      expect(error.message).toBe("Question with identifier '123' not found");
    });

    it('should create error without identifier', () => {
      const error = new QuestionNotFoundError();
      expect(error.message).toBe('Question not found');
    });
  });

  describe('SubmissionNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new SubmissionNotFoundError('SUB001');
      expect(error.message).toBe(
        "Submission with identifier 'SUB001' not found",
      );
      expect(error.code).toBe('SUBMISSION_NOT_FOUND');
    });

    it('should create error with numeric identifier', () => {
      const error = new SubmissionNotFoundError(456);
      expect(error.message).toBe("Submission with identifier '456' not found");
    });

    it('should create error without identifier', () => {
      const error = new SubmissionNotFoundError();
      expect(error.message).toBe('Submission not found');
    });
  });

  describe('InvalidAnswerError', () => {
    it('should create error with question code and reason', () => {
      const error = new InvalidAnswerError('Q001', 'Answer out of range');
      expect(error.message).toBe(
        "Invalid answer for question 'Q001': Answer out of range",
      );
      expect(error.code).toBe('INVALID_ANSWER');
    });

    it('should create error with question code only', () => {
      const error = new InvalidAnswerError('Q001');
      expect(error.message).toBe("Invalid answer for question 'Q001'");
    });
  });

  describe('MissingRequiredAnswerError', () => {
    it('should create error with question code', () => {
      const error = new MissingRequiredAnswerError('Q001');
      expect(error.message).toBe("Missing required answer for question 'Q001'");
      expect(error.code).toBe('MISSING_REQUIRED_ANSWER');
    });
  });

  describe('UnauthorizedSubmissionAccessError', () => {
    it('should create error with default message', () => {
      const error = new UnauthorizedSubmissionAccessError();
      expect(error.message).toBe(
        'You are not authorized to access this submission',
      );
      expect(error.code).toBe('UNAUTHORIZED_SUBMISSION_ACCESS');
    });
  });

  describe('InvalidQuestionGoalError', () => {
    it('should create error with question goal', () => {
      const error = new InvalidQuestionGoalError('invalid_goal');
      expect(error.message).toBe("Invalid question goal: 'invalid_goal'");
      expect(error.code).toBe('INVALID_QUESTION_GOAL');
    });
  });

  describe('DuplicateQuestionNameError', () => {
    it('should create error with question name', () => {
      const error = new DuplicateQuestionNameError('Risk Assessment');
      expect(error.message).toBe(
        "Question with name 'Risk Assessment' already exists",
      );
      expect(error.code).toBe('DUPLICATE_QUESTION_NAME');
    });
  });

  describe('UserHasNoClientError', () => {
    it('should create error with user ID', () => {
      const error = new UserHasNoClientError('USR001');
      expect(error.message).toBe("User 'USR001' has no associated client");
      expect(error.code).toBe('USER_HAS_NO_CLIENT');
    });
  });

  describe('UserHasNoAccountError', () => {
    it('should create error with user ID', () => {
      const error = new UserHasNoAccountError('USR001');
      expect(error.message).toBe("User 'USR001' has no associated account");
      expect(error.code).toBe('USER_HAS_NO_ACCOUNT');
    });
  });

  describe('MaxApprovedPortfoliosReachedError', () => {
    it('should create error with default max approvals', () => {
      const error = new MaxApprovedPortfoliosReachedError();
      expect(error.message).toBe(
        'Maximum number of approved portfolios (3) has been reached. No new submissions allowed.',
      );
      expect(error.code).toBe('MAX_APPROVED_PORTFOLIOS_REACHED');
    });

    it('should create error with custom max approvals', () => {
      const error = new MaxApprovedPortfoliosReachedError(5);
      expect(error.message).toBe(
        'Maximum number of approved portfolios (5) has been reached. No new submissions allowed.',
      );
    });
  });

  describe('AccountNotFoundError', () => {
    it('should create error with account ID', () => {
      const error = new AccountNotFoundError('ACC001');
      expect(error.message).toBe("Account 'ACC001' not found");
      expect(error.code).toBe('ACCOUNT_NOT_FOUND');
    });
  });

  describe('UnauthorizedAccountAccessError', () => {
    it('should create error with account ID', () => {
      const error = new UnauthorizedAccountAccessError('ACC001');
      expect(error.message).toBe(
        "You are not authorized to access account 'ACC001'",
      );
      expect(error.code).toBe('UNAUTHORIZED_ACCOUNT_ACCESS');
    });
  });

  describe('NoDefaultAccountGroupError', () => {
    it('should create error with default message', () => {
      const error = new NoDefaultAccountGroupError();
      expect(error.message).toBe(
        'No default account group found. Please configure an account group first.',
      );
      expect(error.code).toBe('NO_DEFAULT_ACCOUNT_GROUP');
    });
  });

  describe('NoAgentForCompanyError', () => {
    it('should create error with company ID', () => {
      const error = new NoAgentForCompanyError('COMP001');
      expect(error.message).toBe(
        "No agent found for company 'COMP001'. Please configure an agent first.",
      );
      expect(error.code).toBe('NO_AGENT_FOR_COMPANY');
    });
  });

  describe('MaxAccountsPerUserError', () => {
    it('should create error with default max accounts', () => {
      const error = new MaxAccountsPerUserError();
      expect(error.message).toBe(
        'Maximum 3 investment profiles per user reached',
      );
      expect(error.code).toBe('MAX_ACCOUNTS_PER_USER');
    });

    it('should create error with custom max accounts', () => {
      const error = new MaxAccountsPerUserError(5);
      expect(error.message).toBe(
        'Maximum 5 investment profiles per user reached',
      );
    });
  });

  describe('DuplicateRiskLevelError', () => {
    it('should create error with risk level', () => {
      const error = new DuplicateRiskLevelError('conservative');
      expect(error.message).toBe(
        'You already have a conservative risk profile',
      );
      expect(error.code).toBe('DUPLICATE_RISK_LEVEL');
    });
  });

  describe('InconsistentProfileSelectionError', () => {
    it('should create error with reason', () => {
      const error = new InconsistentProfileSelectionError(
        'Risk profile mismatch',
      );
      expect(error.message).toBe('Risk profile mismatch');
      expect(error.code).toBe('INCONSISTENT_PROFILE_SELECTION');
    });
  });
});

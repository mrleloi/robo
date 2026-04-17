import { DomainException } from '@shared/exceptions';

export class QuestionNotFoundError extends DomainException {
  constructor(identifier?: string | number) {
    super(
      identifier
        ? `Question with identifier '${identifier}' not found`
        : 'Question not found',
      'QUESTION_NOT_FOUND',
    );
  }
}

export class SubmissionNotFoundError extends DomainException {
  constructor(identifier?: string | number) {
    super(
      identifier
        ? `Submission with identifier '${identifier}' not found`
        : 'Submission not found',
      'SUBMISSION_NOT_FOUND',
    );
  }
}

export class InvalidAnswerError extends DomainException {
  constructor(questionCode: string, reason?: string) {
    super(
      reason
        ? `Invalid answer for question '${questionCode}': ${reason}`
        : `Invalid answer for question '${questionCode}'`,
      'INVALID_ANSWER',
    );
  }
}

export class MissingRequiredAnswerError extends DomainException {
  constructor(questionCode: string) {
    super(
      `Missing required answer for question '${questionCode}'`,
      'MISSING_REQUIRED_ANSWER',
    );
  }
}

export class UnauthorizedSubmissionAccessError extends DomainException {
  constructor() {
    super(
      'You are not authorized to access this submission',
      'UNAUTHORIZED_SUBMISSION_ACCESS',
    );
  }
}

export class InvalidQuestionGoalError extends DomainException {
  constructor(questionGoal: string) {
    super(`Invalid question goal: '${questionGoal}'`, 'INVALID_QUESTION_GOAL');
  }
}

export class DuplicateQuestionNameError extends DomainException {
  constructor(name: string) {
    super(
      `Question with name '${name}' already exists`,
      'DUPLICATE_QUESTION_NAME',
    );
  }
}

export class UserHasNoClientError extends DomainException {
  constructor(userId: string) {
    super(`User '${userId}' has no associated client`, 'USER_HAS_NO_CLIENT');
  }
}

export class UserHasNoAccountError extends DomainException {
  constructor(userId: string) {
    super(`User '${userId}' has no associated account`, 'USER_HAS_NO_ACCOUNT');
  }
}

export class MaxApprovedPortfoliosReachedError extends DomainException {
  constructor(maxApprovals: number = 3) {
    super(
      `Maximum number of approved portfolios (${maxApprovals}) has been reached. No new submissions allowed.`,
      'MAX_APPROVED_PORTFOLIOS_REACHED',
    );
  }
}

export class AccountNotFoundError extends DomainException {
  constructor(accountId: string) {
    super(`Account '${accountId}' not found`, 'ACCOUNT_NOT_FOUND');
  }
}

export class UnauthorizedAccountAccessError extends DomainException {
  constructor(accountId: string) {
    super(
      `You are not authorized to access account '${accountId}'`,
      'UNAUTHORIZED_ACCOUNT_ACCESS',
    );
  }
}

export class NoDefaultAccountGroupError extends DomainException {
  constructor() {
    super(
      'No default account group found. Please configure an account group first.',
      'NO_DEFAULT_ACCOUNT_GROUP',
    );
  }
}

export class NoAgentForCompanyError extends DomainException {
  constructor(companyId: string) {
    super(
      `No agent found for company '${companyId}'. Please configure an agent first.`,
      'NO_AGENT_FOR_COMPANY',
    );
  }
}

export class MaxAccountsPerUserError extends DomainException {
  constructor(maxAccounts: number = 3) {
    super(
      `Maximum ${maxAccounts} investment profiles per user reached`,
      'MAX_ACCOUNTS_PER_USER',
    );
  }
}

export class DuplicateRiskLevelError extends DomainException {
  constructor(riskLevel: string) {
    super(
      `You already have a ${riskLevel} risk profile`,
      'DUPLICATE_RISK_LEVEL',
    );
  }
}

export class InconsistentProfileSelectionError extends DomainException {
  constructor(reason: string) {
    super(reason, 'INCONSISTENT_PROFILE_SELECTION');
  }
}

export class QuestionnaireAlreadySubmittedError extends DomainException {
  constructor() {
    super(
      'You have already submitted a risk profile questionnaire. Please update your portfolio strategy instead.',
      'QUESTIONNAIRE_ALREADY_SUBMITTED',
    );
  }
}

import { DomainException } from '@shared/exceptions';

export class UserNotFoundError extends DomainException {
  constructor(identifier?: string | number) {
    super(
      identifier
        ? `User with identifier '${identifier}' not found`
        : 'User not found',
      'USER_NOT_FOUND',
    );
  }
}

export class InvalidCredentialsError extends DomainException {
  constructor() {
    super('Invalid credentials', 'INVALID_CREDENTIALS');
  }
}

export class IncorrectPasswordError extends DomainException {
  constructor() {
    super('Incorrect password', 'INCORRECT_PASSWORD');
  }
}

export class InvalidUsernameError extends DomainException {
  constructor(message?: string) {
    super(message ?? 'Invalid username format', 'INVALID_USERNAME');
  }
}

export class WeakPasswordError extends DomainException {
  constructor(message?: string) {
    super(message ?? 'Password is too weak', 'WEAK_PASSWORD');
  }
}

export class UsernameAlreadyExistsError extends DomainException {
  constructor(username: string) {
    super(`Username '${username}' already exists`, 'USERNAME_ALREADY_EXISTS');
  }
}

export class SessionNotFoundError extends DomainException {
  constructor(identifier?: string | number) {
    super(
      identifier
        ? `Session with identifier '${identifier}' not found`
        : 'Session not found',
      'SESSION_NOT_FOUND',
    );
  }
}

export class InvalidSessionError extends DomainException {
  constructor() {
    super('Session is invalid or expired', 'INVALID_SESSION');
  }
}

export class InvalidRoleError extends DomainException {
  constructor(roleId?: string | number) {
    super(
      roleId ? `Role with id '${roleId}' does not exist` : 'Invalid role',
      'INVALID_ROLE',
    );
  }
}

export class NeedLoginViaProviderError extends DomainException {
  constructor(public readonly provider: string) {
    super(`Need login via provider: ${provider}`, 'NEED_LOGIN_VIA_PROVIDER');
  }
}

export class InvalidEmailFormatError extends DomainException {
  constructor() {
    super('Invalid email format', 'INVALID_EMAIL_FORMAT');
  }
}

// User Registration Errors

export class CompanyNotFoundError extends DomainException {
  constructor(companyId: string) {
    super(`Company with id '${companyId}' not found`, 'COMPANY_NOT_FOUND');
  }
}

export class BranchNotFoundError extends DomainException {
  constructor(branchId: string) {
    super(`Branch with id '${branchId}' not found`, 'BRANCH_NOT_FOUND');
  }
}

export class AgentNotFoundError extends DomainException {
  constructor(agentId: string) {
    super(`Agent with id '${agentId}' not found`, 'AGENT_NOT_FOUND');
  }
}

export class ClientNotFoundError extends DomainException {
  constructor(clientId: string) {
    super(`Client with id '${clientId}' not found`, 'CLIENT_NOT_FOUND');
  }
}

export class AccountGroupNotFoundError extends DomainException {
  constructor(accountGroupId: string) {
    super(
      `Account group with id '${accountGroupId}' not found`,
      'ACCOUNT_GROUP_NOT_FOUND',
    );
  }
}

export class AccountGroupRequiredError extends DomainException {
  constructor(userType: string) {
    super(
      `Account group ID is required for '${userType}' user type`,
      'ACCOUNT_GROUP_REQUIRED',
    );
  }
}

export class NoAccountGroupError extends DomainException {
  constructor() {
    super('No account group exists in the system', 'NO_ACCOUNT_GROUP');
  }
}

export class NoBranchForCompanyError extends DomainException {
  constructor(companyId: string) {
    super(
      `No branch found for company '${companyId}'`,
      'NO_BRANCH_FOR_COMPANY',
    );
  }
}

export class NoAgentForBranchError extends DomainException {
  constructor(branchId: string) {
    super(`No agent found for branch '${branchId}'`, 'NO_AGENT_FOR_BRANCH');
  }
}

export class InvalidRoleLinkError extends DomainException {
  constructor(message: string) {
    super(message, 'INVALID_ROLE_LINK');
  }
}

export class BranchRequiredForRoleError extends DomainException {
  constructor(role: string) {
    super(
      `Branch ID is required for role '${role}'`,
      'BRANCH_REQUIRED_FOR_ROLE',
    );
  }
}

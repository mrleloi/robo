import {
  UserNotFoundError,
  InvalidCredentialsError,
  IncorrectPasswordError,
  InvalidUsernameError,
  WeakPasswordError,
  UsernameAlreadyExistsError,
  SessionNotFoundError,
  InvalidSessionError,
  InvalidRoleError,
  NeedLoginViaProviderError,
  InvalidEmailFormatError,
  CompanyNotFoundError,
  BranchNotFoundError,
  AgentNotFoundError,
  ClientNotFoundError,
  AccountGroupNotFoundError,
  AccountGroupRequiredError,
  NoAccountGroupError,
  NoBranchForCompanyError,
  NoAgentForBranchError,
  InvalidRoleLinkError,
  BranchRequiredForRoleError,
} from '@core/domain/identity/errors/identity.errors';
import { DomainException } from '@shared/exceptions';

describe('Identity Errors', () => {
  describe('UserNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new UserNotFoundError('USR001');
      expect(error.message).toBe("User with identifier 'USR001' not found");
      expect(error.code).toBe('USER_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error with numeric identifier', () => {
      const error = new UserNotFoundError(123);
      expect(error.message).toBe("User with identifier '123' not found");
    });

    it('should create error without identifier', () => {
      const error = new UserNotFoundError();
      expect(error.message).toBe('User not found');
    });
  });

  describe('InvalidCredentialsError', () => {
    it('should create error with default message', () => {
      const error = new InvalidCredentialsError();
      expect(error.message).toBe('Invalid credentials');
      expect(error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('IncorrectPasswordError', () => {
    it('should create error with default message', () => {
      const error = new IncorrectPasswordError();
      expect(error.message).toBe('Incorrect password');
      expect(error.code).toBe('INCORRECT_PASSWORD');
    });
  });

  describe('InvalidUsernameError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidUsernameError('Username too short');
      expect(error.message).toBe('Username too short');
      expect(error.code).toBe('INVALID_USERNAME');
    });

    it('should create error with default message', () => {
      const error = new InvalidUsernameError();
      expect(error.message).toBe('Invalid username format');
    });
  });

  describe('WeakPasswordError', () => {
    it('should create error with custom message', () => {
      const error = new WeakPasswordError('Password must be longer');
      expect(error.message).toBe('Password must be longer');
      expect(error.code).toBe('WEAK_PASSWORD');
    });

    it('should create error with default message', () => {
      const error = new WeakPasswordError();
      expect(error.message).toBe('Password is too weak');
    });
  });

  describe('UsernameAlreadyExistsError', () => {
    it('should create error with username', () => {
      const error = new UsernameAlreadyExistsError('johndoe');
      expect(error.message).toBe("Username 'johndoe' already exists");
      expect(error.code).toBe('USERNAME_ALREADY_EXISTS');
    });
  });

  describe('SessionNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new SessionNotFoundError('SES001');
      expect(error.message).toBe("Session with identifier 'SES001' not found");
      expect(error.code).toBe('SESSION_NOT_FOUND');
    });

    it('should create error with numeric identifier', () => {
      const error = new SessionNotFoundError(123);
      expect(error.message).toBe("Session with identifier '123' not found");
    });

    it('should create error without identifier', () => {
      const error = new SessionNotFoundError();
      expect(error.message).toBe('Session not found');
    });
  });

  describe('InvalidSessionError', () => {
    it('should create error with default message', () => {
      const error = new InvalidSessionError();
      expect(error.message).toBe('Session is invalid or expired');
      expect(error.code).toBe('INVALID_SESSION');
    });
  });

  describe('InvalidRoleError', () => {
    it('should create error with role ID', () => {
      const error = new InvalidRoleError('ROLE001');
      expect(error.message).toBe("Role with id 'ROLE001' does not exist");
      expect(error.code).toBe('INVALID_ROLE');
    });

    it('should create error with numeric role ID', () => {
      const error = new InvalidRoleError(123);
      expect(error.message).toBe("Role with id '123' does not exist");
    });

    it('should create error without role ID', () => {
      const error = new InvalidRoleError();
      expect(error.message).toBe('Invalid role');
    });
  });

  describe('NeedLoginViaProviderError', () => {
    it('should create error with provider', () => {
      const error = new NeedLoginViaProviderError('google');
      expect(error.message).toBe('Need login via provider: google');
      expect(error.code).toBe('NEED_LOGIN_VIA_PROVIDER');
      expect(error.provider).toBe('google');
    });
  });

  describe('InvalidEmailFormatError', () => {
    it('should create error with default message', () => {
      const error = new InvalidEmailFormatError();
      expect(error.message).toBe('Invalid email format');
      expect(error.code).toBe('INVALID_EMAIL_FORMAT');
    });
  });

  describe('CompanyNotFoundError', () => {
    it('should create error with company ID', () => {
      const error = new CompanyNotFoundError('COMP001');
      expect(error.message).toBe("Company with id 'COMP001' not found");
      expect(error.code).toBe('COMPANY_NOT_FOUND');
    });
  });

  describe('BranchNotFoundError', () => {
    it('should create error with branch ID', () => {
      const error = new BranchNotFoundError('BRANCH001');
      expect(error.message).toBe("Branch with id 'BRANCH001' not found");
      expect(error.code).toBe('BRANCH_NOT_FOUND');
    });
  });

  describe('AgentNotFoundError', () => {
    it('should create error with agent ID', () => {
      const error = new AgentNotFoundError('AGT001');
      expect(error.message).toBe("Agent with id 'AGT001' not found");
      expect(error.code).toBe('AGENT_NOT_FOUND');
    });
  });

  describe('ClientNotFoundError', () => {
    it('should create error with client ID', () => {
      const error = new ClientNotFoundError('CLT001');
      expect(error.message).toBe("Client with id 'CLT001' not found");
      expect(error.code).toBe('CLIENT_NOT_FOUND');
    });
  });

  describe('AccountGroupNotFoundError', () => {
    it('should create error with account group ID', () => {
      const error = new AccountGroupNotFoundError('ACCGRP001');
      expect(error.message).toBe("Account group with id 'ACCGRP001' not found");
      expect(error.code).toBe('ACCOUNT_GROUP_NOT_FOUND');
    });
  });

  describe('AccountGroupRequiredError', () => {
    it('should create error with user type', () => {
      const error = new AccountGroupRequiredError('client');
      expect(error.message).toBe(
        "Account group ID is required for 'client' user type",
      );
      expect(error.code).toBe('ACCOUNT_GROUP_REQUIRED');
    });
  });

  describe('NoAccountGroupError', () => {
    it('should create error with default message', () => {
      const error = new NoAccountGroupError();
      expect(error.message).toBe('No account group exists in the system');
      expect(error.code).toBe('NO_ACCOUNT_GROUP');
    });
  });

  describe('NoBranchForCompanyError', () => {
    it('should create error with company ID', () => {
      const error = new NoBranchForCompanyError('COMP001');
      expect(error.message).toBe("No branch found for company 'COMP001'");
      expect(error.code).toBe('NO_BRANCH_FOR_COMPANY');
    });
  });

  describe('NoAgentForBranchError', () => {
    it('should create error with branch ID', () => {
      const error = new NoAgentForBranchError('BRANCH001');
      expect(error.message).toBe("No agent found for branch 'BRANCH001'");
      expect(error.code).toBe('NO_AGENT_FOR_BRANCH');
    });
  });

  describe('InvalidRoleLinkError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidRoleLinkError('Invalid link configuration');
      expect(error.message).toBe('Invalid link configuration');
      expect(error.code).toBe('INVALID_ROLE_LINK');
    });
  });

  describe('BranchRequiredForRoleError', () => {
    it('should create error with role', () => {
      const error = new BranchRequiredForRoleError('agent');
      expect(error.message).toBe("Branch ID is required for role 'agent'");
      expect(error.code).toBe('BRANCH_REQUIRED_FOR_ROLE');
    });
  });
});

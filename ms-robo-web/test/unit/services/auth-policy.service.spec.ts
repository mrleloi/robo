import { AuthPolicyService } from '@core/domain/identity/services/auth-policy.service';
import { AuthProvidersEnum } from '@persistence/entities';
import { NeedLoginViaProviderError } from '@core/domain/identity/errors/identity.errors';

describe('AuthPolicyService', () => {
  describe('ensurePasswordLoginAllowed', () => {
    it('should not throw when provider is email', () => {
      expect(() =>
        AuthPolicyService.ensurePasswordLoginAllowed(AuthProvidersEnum.email),
      ).not.toThrow();
    });

    it('should not throw when provider is "email" string', () => {
      expect(() =>
        AuthPolicyService.ensurePasswordLoginAllowed('email'),
      ).not.toThrow();
    });

    it('should throw NeedLoginViaProviderError when provider is not email', () => {
      expect(() =>
        AuthPolicyService.ensurePasswordLoginAllowed('google'),
      ).toThrow(NeedLoginViaProviderError);
    });

    it('should throw with provider name in error', () => {
      const provider = 'facebook';
      try {
        AuthPolicyService.ensurePasswordLoginAllowed(provider);
        fail('Expected error to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(NeedLoginViaProviderError);
        expect(error.message).toContain(provider);
      }
    });

    it('should throw for any non-email provider', () => {
      const nonEmailProviders = ['google', 'apple', 'microsoft', 'sso'];
      for (const provider of nonEmailProviders) {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed(provider),
        ).toThrow(NeedLoginViaProviderError);
      }
    });
  });
});

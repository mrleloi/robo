import { AuthProvidersEnum } from '@persistence/entities';
import { AuthPolicyService } from './auth-policy.service';
import { NeedLoginViaProviderError } from '../errors/identity.errors';

describe('AuthPolicyService', () => {
  describe('ensurePasswordLoginAllowed', () => {
    describe('when provider is email', () => {
      it('should not throw for AuthProvidersEnum.email', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed(AuthProvidersEnum.email),
        ).not.toThrow();
      });

      it('should not throw for email string', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('email'),
        ).not.toThrow();
      });
    });

    describe('when provider is not email', () => {
      it('should throw NeedLoginViaProviderError for google provider', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('google'),
        ).toThrow(NeedLoginViaProviderError);
      });

      it('should throw NeedLoginViaProviderError for facebook provider', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('facebook'),
        ).toThrow(NeedLoginViaProviderError);
      });

      it('should throw NeedLoginViaProviderError for apple provider', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('apple'),
        ).toThrow(NeedLoginViaProviderError);
      });

      it('should throw NeedLoginViaProviderError for any non-email string', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('oauth'),
        ).toThrow(NeedLoginViaProviderError);

        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('sso'),
        ).toThrow(NeedLoginViaProviderError);

        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('ldap'),
        ).toThrow(NeedLoginViaProviderError);
      });

      it('should include provider name in error message', () => {
        const provider = 'google';
        try {
          AuthPolicyService.ensurePasswordLoginAllowed(provider);
          fail('Expected NeedLoginViaProviderError to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(NeedLoginViaProviderError);
          expect((error as NeedLoginViaProviderError).provider).toBe(provider);
          expect((error as NeedLoginViaProviderError).message).toContain(
            provider,
          );
        }
      });

      it('should throw for empty string', () => {
        expect(() => AuthPolicyService.ensurePasswordLoginAllowed('')).toThrow(
          NeedLoginViaProviderError,
        );
      });

      it('should throw for email with different case', () => {
        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('Email'),
        ).toThrow(NeedLoginViaProviderError);

        expect(() =>
          AuthPolicyService.ensurePasswordLoginAllowed('EMAIL'),
        ).toThrow(NeedLoginViaProviderError);
      });
    });
  });
});

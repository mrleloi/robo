import { AuthPolicyService } from '@core/domain/identity/services/auth-policy.service';
import { AuthProvidersEnum } from '@persistence/entities';
import { NeedLoginViaProviderError } from '@core/domain/identity/errors/identity.errors';

describe('AuthPolicyService', () => {
  describe('ensurePasswordLoginAllowed', () => {
    it('should allow password login for email provider', () => {
      // Act & Assert - should not throw
      expect(() => {
        AuthPolicyService.ensurePasswordLoginAllowed(AuthProvidersEnum.email);
      }).not.toThrow();
    });

    it('should throw NeedLoginViaProviderError for non-email provider', () => {
      // Arrange
      const provider = 'google';

      // Act & Assert
      expect(() => {
        AuthPolicyService.ensurePasswordLoginAllowed(provider);
      }).toThrow(NeedLoginViaProviderError);
    });

    it('should include provider name in error message', () => {
      // Arrange
      const provider = 'facebook';

      // Act & Assert
      try {
        AuthPolicyService.ensurePasswordLoginAllowed(provider);
        fail('Expected NeedLoginViaProviderError to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(NeedLoginViaProviderError);
        expect((error as NeedLoginViaProviderError).message).toContain(
          'facebook',
        );
      }
    });

    it('should reject any provider string that is not email', () => {
      // Arrange
      const nonEmailProviders = ['oauth', 'sso', 'ldap', 'saml'];

      // Act & Assert
      nonEmailProviders.forEach((provider) => {
        expect(() => {
          AuthPolicyService.ensurePasswordLoginAllowed(provider);
        }).toThrow(NeedLoginViaProviderError);
      });
    });

    it('should accept email string value', () => {
      // Act & Assert - should not throw with string 'email'
      expect(() => {
        AuthPolicyService.ensurePasswordLoginAllowed('email');
      }).not.toThrow();
    });
  });
});

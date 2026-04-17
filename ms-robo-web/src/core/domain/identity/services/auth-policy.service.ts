import { AuthProvidersEnum } from '@persistence/entities';
import { NeedLoginViaProviderError } from '../errors/identity.errors';

export class AuthPolicyService {
  static ensurePasswordLoginAllowed(
    provider: AuthProvidersEnum | string,
  ): void {
    if (provider !== AuthProvidersEnum.email) {
      throw new NeedLoginViaProviderError(String(provider));
    }
  }
}

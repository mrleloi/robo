import { UserWithRelations } from '../../ports/user-repository.port';
import { LoginResult } from '../login/login.result';

export class SsoLoginResult extends LoginResult {
  constructor(
    token: string,
    tokenExpires: number,
    refreshToken: string,
    userWithRelations: UserWithRelations,
    roleName: string | undefined,
    public readonly idTokenHint: string,
  ) {
    super(token, tokenExpires, refreshToken, userWithRelations, roleName);
  }
}

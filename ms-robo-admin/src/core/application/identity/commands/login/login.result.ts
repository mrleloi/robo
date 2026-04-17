import { UserWithRelations } from '../../ports/user-repository.port';

export class LoginResult {
  constructor(
    public readonly token: string,
    public readonly tokenExpires: number,
    public readonly refreshToken: string,
    public readonly userWithRelations: UserWithRelations,
  ) {}

  get user() {
    return this.userWithRelations.user;
  }
}

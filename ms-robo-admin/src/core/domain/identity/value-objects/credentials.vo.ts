import { Username } from './username.vo';
import { Password } from './password.vo';

export class Credentials {
  private constructor(
    public readonly username: Username,
    public readonly password: Password,
  ) {}

  static create(usernameRaw: string, passwordRaw: string): Credentials {
    const username = Username.create(usernameRaw);
    const password = Password.create(passwordRaw);
    return new Credentials(username, password);
  }
}

import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { PasswordHasherPort } from '@core/application/identity/ports/password-hasher.port';

@Injectable()
export class BcryptPasswordHasherAdapter implements PasswordHasherPort {
  private readonly SALT_ROUNDS = 10;

  async hash(plain: string): Promise<string> {
    const salt = await bcrypt.genSalt(this.SALT_ROUNDS);
    return bcrypt.hash(plain, salt);
  }

  async compare(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }
}

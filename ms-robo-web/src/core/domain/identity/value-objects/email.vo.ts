import { InvalidEmailFormatError } from '../errors/identity.errors';

export class Email {
  private constructor(public readonly value: string) {}

  static create(raw: string): Email {
    const normalized = (raw ?? '').trim().toLowerCase();
    const regex =
      /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;

    if (!normalized || !regex.test(normalized)) {
      throw new InvalidEmailFormatError();
    }

    return new Email(normalized);
  }
}

import { WeakPasswordError } from '../errors/identity.errors';

export class Password {
  private static readonly MIN_LENGTH = 6;

  private constructor(public readonly value: string) {}

  static create(raw: string, minLength = Password.MIN_LENGTH): Password {
    const value = raw ?? '';

    if (value.trim().length < minLength) {
      throw new WeakPasswordError(
        `Password must be at least ${minLength} characters`,
      );
    }

    return new Password(value);
  }

  equals(other: Password): boolean {
    return this.value === other.value;
  }
}

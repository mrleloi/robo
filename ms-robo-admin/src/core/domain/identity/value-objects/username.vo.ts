import { InvalidUsernameError } from '../errors/identity.errors';

export class Username {
  private constructor(public readonly value: string) {}

  static create(raw: string): Username {
    const normalized = (raw ?? '').trim().toLowerCase();

    if (!normalized || normalized.length < 3) {
      throw new InvalidUsernameError('Username must be at least 3 characters');
    }

    return new Username(normalized);
  }

  equals(other: Username): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

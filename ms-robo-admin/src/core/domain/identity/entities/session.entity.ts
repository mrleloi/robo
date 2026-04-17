import { User } from './user.entity';

export interface CreateSessionProps {
  user: User;
  hash: string;
}

export interface SessionProps {
  id: string;
  user: User;
  hash: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

/**
 * Session domain entity.
 * Represents an active user session for authentication.
 */
export class Session {
  public readonly id: string;
  public readonly user: User;
  public readonly hash: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;
  public readonly deletedAt?: Date;

  private constructor(props: SessionProps) {
    this.id = props.id;
    this.user = props.user;
    this.hash = props.hash;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.deletedAt = props.deletedAt;
  }

  /**
   * Reconstitute a Session from persistence data.
   */
  static reconstitute(props: SessionProps): Session {
    return new Session(props);
  }

  /**
   * Create new session data (for use before persistence).
   */
  static create(
    props: CreateSessionProps,
  ): Omit<SessionProps, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      user: props.user,
      hash: props.hash,
    };
  }

  isValid(): boolean {
    return !this.isDeleted();
  }

  isDeleted(): boolean {
    return this.deletedAt !== undefined && this.deletedAt !== null;
  }

  belongsTo(userId: string): boolean {
    return this.user.id === userId;
  }
}

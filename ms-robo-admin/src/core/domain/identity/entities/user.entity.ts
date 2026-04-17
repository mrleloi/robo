export interface CreateUserProps {
  username: string;
  password?: string;
  keycloakSubjectId?: string | null;
  email?: string | null;
  referenceId?: string | null;
  roleId: string;
  firstName?: string | null;
  lastName?: string | null;
  companyId: string;
  contactId?: string | null;
}

export interface UserProps {
  id: string;
  username: string;
  password?: string;
  keycloakSubjectId: string | null;
  email?: string | null;
  referenceId?: string | null;
  roleId: string;
  firstName?: string | null;
  lastName?: string | null;
  companyId: string;
  contactId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

/**
 * User domain entity.
 * Represents a user in the system with their identity and role.
 * Role is now managed via roleId reference to Role entity.
 */
export class User {
  public readonly id: string;
  public readonly username: string;
  public readonly password?: string;
  public readonly keycloakSubjectId: string | null;
  public readonly email?: string | null;
  public readonly referenceId?: string | null;
  public readonly roleId: string;
  public readonly firstName?: string | null;
  public readonly lastName?: string | null;
  public readonly companyId: string;
  public readonly contactId?: string | null;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;
  public readonly deletedAt?: Date;

  private constructor(props: UserProps) {
    this.id = props.id;
    this.username = props.username;
    this.password = props.password;
    this.keycloakSubjectId = props.keycloakSubjectId;
    this.email = props.email;
    this.referenceId = props.referenceId;
    this.roleId = props.roleId;
    this.firstName = props.firstName;
    this.lastName = props.lastName;
    this.companyId = props.companyId;
    this.contactId = props.contactId;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.deletedAt = props.deletedAt;
  }

  /**
   * Reconstitute a User from persistence data.
   */
  static reconstitute(props: UserProps): User {
    return new User(props);
  }

  /**
   * Create a new User (for use before persistence).
   */
  static create(
    props: CreateUserProps,
  ): Omit<UserProps, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      username: props.username,
      password: props.password,
      keycloakSubjectId: props.keycloakSubjectId ?? null,
      email: props.email ?? null,
      referenceId: props.referenceId ?? null,
      roleId: props.roleId,
      firstName: props.firstName ?? null,
      lastName: props.lastName ?? null,
      companyId: props.companyId,
      contactId: props.contactId ?? null,
    };
  }

  get fullName(): string {
    const parts = [this.firstName, this.lastName].filter(Boolean);
    return parts.join(' ') || this.username;
  }

  isDeleted(): boolean {
    return this.deletedAt !== undefined && this.deletedAt !== null;
  }
}

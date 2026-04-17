export class CreateUserCommand {
  constructor(
    // User info
    public readonly username: string,
    public readonly password?: string,
    public readonly roleId?: string,
    public readonly firstName?: string | null,
    public readonly lastName?: string | null,

    // Organization info (required)
    public readonly companyId?: string,
    public readonly contactId?: string | null,
  ) {}
}

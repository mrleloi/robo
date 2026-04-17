export class UpdateUserCommand {
  constructor(
    public readonly id: string,
    public readonly username?: string,
    public readonly password?: string,
    public readonly roleId?: string,
    public readonly firstName?: string | null,
    public readonly lastName?: string | null,
  ) {}
}

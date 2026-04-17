export class UpdateAccountCommand {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
    public readonly name?: string,
    public readonly updatedBy?: string,
    public readonly updatedIp?: string,
  ) {}
}

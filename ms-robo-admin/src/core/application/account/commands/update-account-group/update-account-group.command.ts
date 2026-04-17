export class UpdateAccountGroupCommand {
  constructor(
    public readonly id: string,
    public readonly name?: string,
    public readonly category?: string,
    public readonly tradeSource?: string,
  ) {}
}

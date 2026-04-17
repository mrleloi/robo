export class CreateAccountGroupCommand {
  constructor(
    public readonly name: string,
    public readonly category: string,
    public readonly tradeSource: string,
  ) {}
}

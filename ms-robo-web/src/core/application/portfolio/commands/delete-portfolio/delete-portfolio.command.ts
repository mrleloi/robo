export class DeletePortfolioCommand {
  constructor(
    public readonly portfolioId: string,
    public readonly userId: string,
  ) {}
}

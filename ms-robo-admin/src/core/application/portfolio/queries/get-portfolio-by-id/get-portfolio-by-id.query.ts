export class GetPortfolioByIdQuery {
  constructor(
    public readonly portfolioId: string,
    public readonly userId?: string,
  ) {}
}

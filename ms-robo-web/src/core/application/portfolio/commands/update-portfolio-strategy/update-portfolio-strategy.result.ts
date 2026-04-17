import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';

export class UpdatePortfolioStrategyResult {
  constructor(public readonly portfolio: PortfolioEntity) {}
}

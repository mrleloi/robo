import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

export class UpdatePortfolioStrategyCommand {
  constructor(
    public readonly userId: string,
    public readonly newRiskLevel: RiskLevel,
  ) {}
}

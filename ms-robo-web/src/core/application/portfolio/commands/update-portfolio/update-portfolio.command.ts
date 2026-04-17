import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

export class UpdatePortfolioCommand {
  constructor(
    public readonly portfolioId: string,
    public readonly userId: string,
    public readonly name?: string,
    public readonly description?: string,
    public readonly riskLevel?: RiskLevel,
    public readonly updatedBy?: string,
    public readonly updatedIp?: string,
  ) {}
}

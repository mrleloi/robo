import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { PortfolioStatus } from '@persistence/entities/enums/portfolio.enum';

export class UpdatePortfolioCommand {
  constructor(
    public readonly portfolioId: string,
    public readonly userId?: string,
    public readonly name?: string,
    public readonly description?: string,
    public readonly riskLevel?: RiskLevel,
    public readonly updatedBy?: string,
    public readonly updatedIp?: string,
    public readonly status?: PortfolioStatus,
    public readonly isPrimary?: boolean,
  ) {}
}

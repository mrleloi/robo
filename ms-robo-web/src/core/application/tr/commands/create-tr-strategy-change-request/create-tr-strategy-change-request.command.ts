export class CreateTrStrategyChangeRequestCommand {
  constructor(
    public readonly trUserId: string,
    public readonly targetUserId: string,
    public readonly currentPortfolioId: string,
    public readonly newRiskLevel: 'high' | 'medium' | 'low',
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}

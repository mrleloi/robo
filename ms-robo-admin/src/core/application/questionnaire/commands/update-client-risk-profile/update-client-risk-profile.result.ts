export class UpdateClientRiskProfileResult {
  constructor(
    public readonly submissionId: string,
    public readonly userId: string,
    public readonly riskProfileType: string,
    public readonly riskLevel: string,
    public readonly isOverridden: boolean,
    public readonly portfolioId: string | null,
  ) {}
}

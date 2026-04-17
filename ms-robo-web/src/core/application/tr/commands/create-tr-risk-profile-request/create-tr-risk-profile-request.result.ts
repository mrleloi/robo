export class CreateTrRiskProfileRequestResult {
  constructor(
    public readonly requestId: string,
    public readonly submissionId: string,
    public readonly targetUserId: string,
    public readonly suggestedRiskLevel: string,
    public readonly riskProfileType: string,
    public readonly status: string,
  ) {}
}

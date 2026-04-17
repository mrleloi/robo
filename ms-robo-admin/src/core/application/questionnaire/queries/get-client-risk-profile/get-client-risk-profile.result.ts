export class ClientRiskProfileResult {
  constructor(
    public readonly submissionId: string,
    public readonly userId: string,
    public readonly riskProfileType: string,
    public readonly riskLevel: string,
    public readonly score: number | null,
    public readonly isOverridden: boolean,
    public readonly answerDate: Date,
    public readonly answers: {
      questionId: string;
      questionName?: string;
      answer: string;
    }[],
    public readonly portfolio: {
      id: string;
      name?: string;
      riskLevel: string;
    } | null,
    public readonly accountId: string | null = null,
    public readonly portfolioId: string | null = null,
  ) {}
}

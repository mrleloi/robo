export interface ClientAccountPortfolio {
  id: string;
  name: string | null;
  riskLevel: string;
}

export interface ClientAccountRiskProfile {
  submissionId: string;
  riskProfileType: string;
  score: number | null;
  isOverridden: boolean;
}

export interface ClientAccountItem {
  accountId: string;
  accountName: string | null;
  portfolio: ClientAccountPortfolio | null;
  riskProfile: ClientAccountRiskProfile | null;
  hasPendingRequest: boolean;
}

export class GetClientAccountsResult {
  constructor(public readonly accounts: ClientAccountItem[]) {}
}

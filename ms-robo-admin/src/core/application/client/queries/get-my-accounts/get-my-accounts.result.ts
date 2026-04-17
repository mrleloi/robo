import { EntityStatus, RiskLevel } from '@persistence/entities';

export interface PortfolioBasicInfo {
  id: string;
  name: string | null;
  riskLevel: RiskLevel;
}

export interface AccountWithPortfolio {
  id: string;
  name: string | null;
  status: EntityStatus;
  portfolio: PortfolioBasicInfo | null;
}

export type GetMyAccountsResult = AccountWithPortfolio[];

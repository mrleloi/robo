export const ENTITY_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  SUSPENDED: 'SUSPENDED',
  CLOSED: 'CLOSED',
} as const;

export type EntityStatus = (typeof ENTITY_STATUS)[keyof typeof ENTITY_STATUS];

export const RISK_LEVEL = {
  CONSERVATIVE: 'CONSERVATIVE',
  MODERATE: 'MODERATE',
  BALANCED: 'BALANCED',
  GROWTH: 'GROWTH',
  AGGRESSIVE: 'AGGRESSIVE',
} as const;

export type RiskLevel = (typeof RISK_LEVEL)[keyof typeof RISK_LEVEL];

export interface PortfolioBasic {
  id: string;
  name: string | null;
  riskLevel: RiskLevel;
}

export interface ClientAccount {
  id: string;
  name: string | null;
  status: EntityStatus;
  portfolio: PortfolioBasic | null;
}

export interface ClientAccountsResponse {
  data: ClientAccount[];
}

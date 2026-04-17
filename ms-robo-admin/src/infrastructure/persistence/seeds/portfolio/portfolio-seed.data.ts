/**
 * Seed data for Portfolios and Portfolio Details.
 * Contains model portfolios with target allocations for different risk profiles.
 */

import { RiskLevel } from '@persistence/entities/enums';

export interface PortfolioDetailSeedData {
  isin: string; // Reference to instrument by ISIN
  name: string; // Description (e.g., "US Equities")
  assetClass: string; // e.g., "Equities", "Fixed Income", "Commodities"
  market: string | null; // Market description
  weightage: number; // Decimal (0.012 = 1.2%)
}

export interface PortfolioSeedData {
  name: string;
  description: string;
  riskLevel: RiskLevel;
  companyName: string; // Reference to company
  details: PortfolioDetailSeedData[];
}

export const portfolioSeedData: PortfolioSeedData[] = [
  // ============================================================================
  // AGGRESSIVE PORTFOLIO (Risk Level: HIGH)
  // ============================================================================
  {
    name: 'Aggressive',
    description:
      'High-growth portfolio for aggressive investors with higher risk tolerance',
    riskLevel: RiskLevel.HIGH,
    companyName: 'UOB Kay Hian',
    details: [
      {
        isin: 'AU000000VAS1',
        name: 'Australia Equities',
        assetClass: 'Equities',
        market: 'Australia',
        weightage: 0.012, // 1.2%
      },
      {
        isin: 'CA46430J1012',
        name: 'Canada Equities',
        assetClass: 'Equities',
        market: 'Canada',
        weightage: 0.024, // 2.4%
      },
      {
        isin: 'JP3027630007',
        name: 'Japan Equities',
        assetClass: 'Equities',
        market: 'Japan',
        weightage: 0.041, // 4.1%
      },
      {
        isin: 'IE00B4PY7Y77',
        name: 'U.S. Corporate High Yield',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.0, // 0.0%
      },
      {
        isin: 'IE00B44CGS96',
        name: 'U.S. Aggregate Bonds',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.025, // 2.5%
      },
      {
        isin: 'IE00B5M4WH52',
        name: 'Emerging Market Local Currency Bonds',
        assetClass: 'Fixed Income',
        market: 'Emerging Markets',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B66F4759',
        name: 'EUR High Yield Bonds',
        assetClass: 'Fixed Income',
        market: 'Europe',
        weightage: 0.15, // 15.0%
      },
      {
        isin: 'IE00BKM4GZ66',
        name: 'Emerging Market Equities',
        assetClass: 'Equities',
        market: 'Emerging Markets',
        weightage: 0.03, // 3.0%
      },
      {
        isin: 'IE0032895942',
        name: 'US Investment Grade Bonds',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B2NPKV68',
        name: 'Emerging Market US$ Bonds',
        assetClass: 'Fixed Income',
        market: 'Emerging Markets',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B3XXRP09',
        name: 'US Equities',
        assetClass: 'Equities',
        market: 'US',
        weightage: 0.535, // 53.5%
      },
      {
        isin: 'IE00B945VV12',
        name: 'Europe Equities',
        assetClass: 'Equities',
        market: 'Europe',
        weightage: 0.102, // 10.2%
      },
      {
        isin: 'US4642852044',
        name: 'Gold',
        assetClass: 'Commodities',
        market: null,
        weightage: 0.02, // 2.0%
      },
    ],
  },

  // ============================================================================
  // MODERATE PORTFOLIO (Risk Level: MEDIUM)
  // ============================================================================
  {
    name: 'Moderate',
    description:
      'Balanced portfolio for moderate risk investors seeking growth with stability',
    riskLevel: RiskLevel.MEDIUM,
    companyName: 'UOB Kay Hian',
    details: [
      {
        isin: 'AU000000VAS1',
        name: 'Australia Equities',
        assetClass: 'Equities',
        market: 'Australia',
        weightage: 0.008, // 0.8%
      },
      {
        isin: 'CA46430J1012',
        name: 'Canada Equities',
        assetClass: 'Equities',
        market: 'Canada',
        weightage: 0.016, // 1.6%
      },
      {
        isin: 'JP3027630007',
        name: 'Japan Equities',
        assetClass: 'Equities',
        market: 'Japan',
        weightage: 0.027, // 2.7%
      },
      {
        isin: 'IE00B4PY7Y77',
        name: 'U.S. Corporate High Yield',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.0, // 0.0%
      },
      {
        isin: 'IE00B44CGS96',
        name: 'U.S. Aggregate Bonds',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.265, // 26.5%
      },
      {
        isin: 'IE00B5M4WH52',
        name: 'Emerging Market Local Currency Bonds',
        assetClass: 'Fixed Income',
        market: 'Emerging Markets',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B66F4759',
        name: 'EUR High Yield Bonds',
        assetClass: 'Fixed Income',
        market: 'Europe',
        weightage: 0.15, // 15.0%
      },
      {
        isin: 'IE00BKM4GZ66',
        name: 'Emerging Market Equities',
        assetClass: 'Equities',
        market: 'Emerging Markets',
        weightage: 0.03, // 3.0%
      },
      {
        isin: 'IE0032895942',
        name: 'US Investment Grade Bonds',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B2NPKV68',
        name: 'Emerging Market US$ Bonds',
        assetClass: 'Fixed Income',
        market: 'Emerging Markets',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B3XXRP09',
        name: 'US Equities',
        assetClass: 'Equities',
        market: 'US',
        weightage: 0.356, // 35.6%
      },
      {
        isin: 'IE00B945VV12',
        name: 'Europe Equities',
        assetClass: 'Equities',
        market: 'Europe',
        weightage: 0.068, // 6.8%
      },
      {
        isin: 'US4642852044',
        name: 'Gold',
        assetClass: 'Commodities',
        market: null,
        weightage: 0.02, // 2.0%
      },
    ],
  },

  // ============================================================================
  // CONSERVATIVE PORTFOLIO (Risk Level: LOW)
  // ============================================================================
  {
    name: 'Conservative',
    description:
      'Capital preservation portfolio for conservative investors prioritizing stability',
    riskLevel: RiskLevel.LOW,
    companyName: 'UOB Kay Hian',
    details: [
      {
        isin: 'AU000000VAS1',
        name: 'Australia Equities',
        assetClass: 'Equities',
        market: 'Australia',
        weightage: 0.003, // 0.3%
      },
      {
        isin: 'CA46430J1012',
        name: 'Canada Equities',
        assetClass: 'Equities',
        market: 'Canada',
        weightage: 0.005, // 0.5%
      },
      {
        isin: 'JP3027630007',
        name: 'Japan Equities',
        assetClass: 'Equities',
        market: 'Japan',
        weightage: 0.009, // 0.9%
      },
      {
        isin: 'IE00B4PY7Y77',
        name: 'U.S. Corporate High Yield',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.0, // 0.0%
      },
      {
        isin: 'IE00B44CGS96',
        name: 'U.S. Aggregate Bonds',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.591, // 59.1%
      },
      {
        isin: 'IE00B5M4WH52',
        name: 'Emerging Market Local Currency Bonds',
        assetClass: 'Fixed Income',
        market: 'Emerging Markets',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B66F4759',
        name: 'EUR High Yield Bonds',
        assetClass: 'Fixed Income',
        market: 'Europe',
        weightage: 0.15, // 15.0%
      },
      {
        isin: 'IE00BKM4GZ66',
        name: 'Emerging Market Equities',
        assetClass: 'Equities',
        market: 'Emerging Markets',
        weightage: 0.03, // 3.0%
      },
      {
        isin: 'IE0032895942',
        name: 'US Investment Grade Bonds',
        assetClass: 'Fixed Income',
        market: 'US',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B2NPKV68',
        name: 'Emerging Market US$ Bonds',
        assetClass: 'Fixed Income',
        market: 'Emerging Markets',
        weightage: 0.02, // 2.0%
      },
      {
        isin: 'IE00B3XXRP09',
        name: 'US Equities',
        assetClass: 'Equities',
        market: 'US',
        weightage: 0.112, // 11.2%
      },
      {
        isin: 'IE00B945VV12',
        name: 'Europe Equities',
        assetClass: 'Equities',
        market: 'Europe',
        weightage: 0.021, // 2.1%
      },
      {
        isin: 'US4642852044',
        name: 'Gold',
        assetClass: 'Commodities',
        market: null,
        weightage: 0.02, // 2.0%
      },
    ],
  },

  // ============================================================================
  // 100% CASH PORTFOLIO (Risk Level: LOW)
  // ============================================================================
  {
    name: '100% Cash',
    description: 'Cash-only portfolio for maximum capital preservation',
    riskLevel: RiskLevel.LOW,
    companyName: 'UOB Kay Hian',
    details: [
      {
        isin: 'SGD',
        name: 'SGD Cash',
        assetClass: 'Cash',
        market: 'Singapore',
        weightage: 1.0, // 100%
      },
    ],
  },
];

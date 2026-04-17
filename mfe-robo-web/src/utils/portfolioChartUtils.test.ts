import type { PortfolioDetail } from '@/apis/portfolio';
import { describe, expect, it } from 'vitest';

import {
  ALLOCATION_CHART_COLORS,
  portfolioDetailsToAssetAllocation,
  portfolioDetailsToEquityBreakdown,
  portfolioDetailsToTableData,
} from './portfolioChartUtils';

const createDetail = (overrides: Partial<PortfolioDetail> = {}): PortfolioDetail => ({
  id: '1',
  lineId: 1,
  name: 'US Equities',
  instrumentId: 'inst-1',
  instrumentName: null,
  assetClass: 'Equity',
  market: 'US',
  weightage: 0.5,
  ...overrides,
});

describe('portfolioDetailsToAssetAllocation', () => {
  it('should convert details to chart data with percentage values', () => {
    const details = [
      createDetail({ name: 'US Equities', weightage: 0.535 }),
      createDetail({ name: 'Bonds', weightage: 0.3, lineId: 2, id: '2' }),
    ];

    const result = portfolioDetailsToAssetAllocation(details);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      name: 'US Equities',
      value: 53.5,
      color: ALLOCATION_CHART_COLORS[0],
    });
    expect(result[1]).toEqual({
      name: 'Bonds',
      value: 30,
      color: ALLOCATION_CHART_COLORS[1],
    });
  });

  it('should group by name and sum weightage', () => {
    const details = [
      createDetail({ name: 'US Equities', weightage: 0.3 }),
      createDetail({ name: 'US Equities', weightage: 0.2, lineId: 2, id: '2' }),
    ];

    const result = portfolioDetailsToAssetAllocation(details);

    expect(result).toHaveLength(1);
    expect(result[0].value).toBe(50);
  });

  it('should skip items with null or zero weightage', () => {
    const details = [
      createDetail({ name: 'A', weightage: null }),
      createDetail({ name: 'B', weightage: 0, lineId: 2, id: '2' }),
      createDetail({ name: 'C', weightage: 0.5, lineId: 3, id: '3' }),
    ];

    const result = portfolioDetailsToAssetAllocation(details);

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('C');
  });

  it('should fallback to assetClass then "Other" for name', () => {
    const details = [
      createDetail({ name: null, assetClass: 'Fixed Income', weightage: 0.4 }),
      createDetail({ name: null, assetClass: null, weightage: 0.1, lineId: 2, id: '2' }),
    ];

    const result = portfolioDetailsToAssetAllocation(details);

    expect(result[0].name).toBe('Fixed Income');
    expect(result[1].name).toBe('Other');
  });

  it('should return empty array for empty input', () => {
    expect(portfolioDetailsToAssetAllocation([])).toEqual([]);
  });

  it('should cycle colors when more items than colors', () => {
    const details = ALLOCATION_CHART_COLORS.map((_, i) =>
      createDetail({ name: `Asset ${i}`, weightage: 0.01, lineId: i, id: `${i}` }),
    );
    // Add one more to cycle
    details.push(createDetail({ name: 'Extra', weightage: 0.01, lineId: 99, id: '99' }));

    const result = portfolioDetailsToAssetAllocation(details);

    expect(result[result.length - 1].color).toBe(ALLOCATION_CHART_COLORS[0]);
  });
});

describe('portfolioDetailsToEquityBreakdown', () => {
  it('should group by assetClass with specific colors', () => {
    const details = [
      createDetail({ assetClass: 'Equity', weightage: 0.6 }),
      createDetail({ assetClass: 'Fixed Income', weightage: 0.3, lineId: 2, id: '2' }),
      createDetail({ assetClass: 'Commodities', weightage: 0.1, lineId: 3, id: '3' }),
    ];

    const result = portfolioDetailsToEquityBreakdown(details);

    expect(result).toHaveLength(3);
    expect(result.find((r) => r.name === 'Equity')).toEqual({
      name: 'Equity',
      value: 60,
      color: '#64B5F6',
    });
    expect(result.find((r) => r.name === 'Fixed Income')).toEqual({
      name: 'Fixed Income',
      value: 30,
      color: '#424242',
    });
    expect(result.find((r) => r.name === 'Commodities')).toEqual({
      name: 'Commodities',
      value: 10,
      color: '#FFD700',
    });
  });

  it('should use "Other" for null assetClass', () => {
    const details = [createDetail({ assetClass: null, weightage: 0.5 })];

    const result = portfolioDetailsToEquityBreakdown(details);

    expect(result[0].name).toBe('Other');
    expect(result[0].color).toBe('#90A4AE');
  });

  it('should use fallback color for unknown asset class', () => {
    const details = [createDetail({ assetClass: 'Crypto', weightage: 0.2 })];

    const result = portfolioDetailsToEquityBreakdown(details);

    expect(result[0].color).toBe('#90A4AE');
  });

  it('should skip items with null or zero weightage', () => {
    const details = [
      createDetail({ assetClass: 'Equity', weightage: null }),
      createDetail({ assetClass: 'Equity', weightage: 0, lineId: 2, id: '2' }),
    ];

    expect(portfolioDetailsToEquityBreakdown(details)).toEqual([]);
  });
});

describe('portfolioDetailsToTableData', () => {
  it('should convert details to table rows sorted by allocation descending', () => {
    const details = [
      createDetail({ name: 'Bonds', assetClass: 'Fixed Income', weightage: 0.3 }),
      createDetail({ name: 'Stocks', assetClass: 'Equity', weightage: 0.7, lineId: 2, id: '2' }),
    ];

    const result = portfolioDetailsToTableData(details);

    expect(result).toEqual([
      { name: 'Stocks', assetClass: 'Equity', allocation: '70.00' },
      { name: 'Bonds', assetClass: 'Fixed Income', allocation: '30.00' },
    ]);
  });

  it('should filter out null and zero weightage', () => {
    const details = [
      createDetail({ name: 'A', weightage: null }),
      createDetail({ name: 'B', weightage: 0, lineId: 2, id: '2' }),
      createDetail({ name: 'C', weightage: 0.5, lineId: 3, id: '3' }),
    ];

    const result = portfolioDetailsToTableData(details);

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('C');
  });

  it('should use fallback values for null name and assetClass', () => {
    const details = [createDetail({ name: null, assetClass: null, weightage: 0.25 })];

    const result = portfolioDetailsToTableData(details);

    expect(result[0]).toEqual({ name: 'Unknown', assetClass: 'Other', allocation: '25.00' });
  });

  it('should return empty array for empty input', () => {
    expect(portfolioDetailsToTableData([])).toEqual([]);
  });
});

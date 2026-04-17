import type { PortfolioDetail } from '@/apis/portfolio';

/**
 * Shared color palette for asset allocation charts.
 * Must be kept in sync with mfe-robo-admin's ALLOCATION_CHART_COLORS.
 */
export const ALLOCATION_CHART_COLORS = [
  '#4CAF50',
  '#8BC34A',
  '#CDDC39',
  '#FFC107',
  '#FF9800',
  '#FF5722',
  '#9C27B0',
  '#673AB7',
  '#3F51B5',
  '#2196F3',
  '#00BCD4',
  '#009688',
  '#FFD700',
  '#90A4AE',
  '#795548',
];

/**
 * Shared Highcharts pie chart configuration for asset allocation.
 * Must be kept in sync with mfe-robo-admin's ALLOCATION_PIE_OPTIONS.
 */
export const ALLOCATION_PIE_OPTIONS: Highcharts.Options = {
  chart: {
    type: 'pie',
    backgroundColor: 'transparent',
  },
  title: { text: '' },
  credits: { enabled: false },
  tooltip: {
    pointFormat: '<b>{point.percentage:.1f}%</b>',
  },
  plotOptions: {
    pie: {
      innerSize: '60%',
      dataLabels: {
        enabled: true,
        format: '{point.name}',
        distance: 20,
        style: {
          fontSize: '14px',
          fontWeight: '500',
          textOutline: 'none',
        },
        connectorWidth: 1,
        connectorColor: '#999',
      },
      showInLegend: false,
    },
  },
};

export interface ChartDataItem {
  name: string;
  value: number;
  color: string;
}

/**
 * Convert portfolio details from the API into chart-ready data.
 * Groups by asset class and sums weightage values.
 * Weightage from API is a decimal (e.g., 0.535 = 53.5%).
 */
export function portfolioDetailsToAssetAllocation(details: PortfolioDetail[]): ChartDataItem[] {
  const grouped = new Map<string, number>();

  for (const detail of details) {
    if (detail.weightage == null || detail.weightage === 0) continue;
    const key = detail.name ?? detail.assetClass ?? 'Other';
    const current = grouped.get(key) ?? 0;
    // API returns decimal (0.535 = 53.5%), convert to percentage
    grouped.set(key, current + detail.weightage * 100);
  }

  const items: ChartDataItem[] = [];
  let colorIndex = 0;

  for (const [name, value] of grouped) {
    items.push({
      name,
      value: Math.round(value * 100) / 100, // round to 2 decimals
      color: ALLOCATION_CHART_COLORS[colorIndex % ALLOCATION_CHART_COLORS.length],
    });
    colorIndex++;
  }

  return items;
}

/**
 * Convert portfolio details into equity breakdown chart data.
 * Groups by asset class (Equity, Fixed Income, Commodities, etc.).
 */
export function portfolioDetailsToEquityBreakdown(details: PortfolioDetail[]): ChartDataItem[] {
  const EQUITY_COLORS: Record<string, string> = {
    Equity: '#64B5F6',
    'Fixed Income': '#424242',
    Commodities: '#FFD700',
    Other: '#90A4AE',
  };

  const grouped = new Map<string, number>();

  for (const detail of details) {
    if (detail.weightage == null || detail.weightage === 0) continue;
    const key = detail.assetClass ?? 'Other';
    const current = grouped.get(key) ?? 0;
    grouped.set(key, current + detail.weightage * 100);
  }

  const items: ChartDataItem[] = [];
  for (const [name, value] of grouped) {
    items.push({
      name,
      value: Math.round(value * 100) / 100,
      color: EQUITY_COLORS[name] || '#90A4AE',
    });
  }

  return items;
}

/**
 * Convert portfolio details into table data for the allocation breakdown table.
 */
export function portfolioDetailsToTableData(
  details: PortfolioDetail[],
): Array<{ name: string; assetClass: string; allocation: string }> {
  return details
    .filter((d) => d.weightage != null && d.weightage > 0)
    .map((d) => ({
      name: d.name ?? 'Unknown',
      assetClass: d.assetClass ?? 'Other',
      allocation: (d.weightage! * 100).toFixed(2),
    }))
    .sort((a, b) => parseFloat(b.allocation) - parseFloat(a.allocation));
}

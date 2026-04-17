import { Card, CardContent, CardHeader } from '@heroui/react';

import type { PortfolioTemplateDetail } from '../types/portfolio-template.types';
import { AllocationChart } from './AllocationChart';
import { AllocationTable } from './AllocationTable';

interface AllocationSectionProps {
  readonly details: PortfolioTemplateDetail[];
}

/** Maps portfolio/template details to per-instrument chart data. */
function mapDetailsToChartData(details: PortfolioTemplateDetail[]) {
  return details.map((d) => ({
    name: d.instrument?.shortName ?? d.instrument?.name ?? d.name ?? d.instrumentId ?? 'Unknown',
    weight: d.weightage * 100,
  }));
}

/** Aggregates allocation weightages by asset class for the breakdown chart. */
function aggregateByAssetClass(details: PortfolioTemplateDetail[]) {
  const grouped = new Map<string, number>();
  for (const d of details) {
    const key = d.assetClass ?? 'Other';
    grouped.set(key, (grouped.get(key) ?? 0) + d.weightage * 100);
  }
  return Array.from(grouped, ([name, weight]) => ({ name, weight }));
}

export function AllocationSection({ details }: AllocationSectionProps) {
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">Instrument Allocation</h3>
          </CardHeader>
          <CardContent>
            <AllocationChart data={mapDetailsToChartData(details)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">Asset Class Breakdown</h3>
          </CardHeader>
          <CardContent>
            <AllocationChart data={aggregateByAssetClass(details)} />
          </CardContent>
        </Card>
      </div>

      <h3 className="text-lg font-semibold mb-4">Instrument Allocations</h3>
      <AllocationTable details={details} />
    </>
  );
}

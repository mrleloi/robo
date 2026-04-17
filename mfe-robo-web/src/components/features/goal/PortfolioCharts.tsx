import type { PortfolioData } from '@/data/portfolioData';

import { PieChart } from '@/components/common/charts';

interface PortfolioChartsProps {
  portfolioData: PortfolioData;
}

export default function PortfolioCharts({ portfolioData }: PortfolioChartsProps) {
  return (
    <div className="space-y-6">
      <div>
        <PieChart data={portfolioData.assetAllocation} />
      </div>

      <div>
        <PieChart data={portfolioData.equity} />
      </div>
    </div>
  );
}

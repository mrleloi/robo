import { useRef } from 'react';

import { ALLOCATION_CHART_COLORS, ALLOCATION_PIE_OPTIONS } from '@/utils/portfolioChartUtils';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface PortfolioData {
  name: string;
  value: number;
  color: string;
}

interface PortfolioDonutChartProps {
  data: PortfolioData[];
}

export default function PortfolioDonutChart({ data }: PortfolioDonutChartProps) {
  const chartRef = useRef<HighchartsReact.RefObject>(null);

  const options: Highcharts.Options = {
    ...ALLOCATION_PIE_OPTIONS,
    chart: {
      ...ALLOCATION_PIE_OPTIONS.chart,
      height: 200,
    },
    tooltip: {
      pointFormat: '<b>{point.percentage:.2f}%</b>',
    },
    series: [
      {
        type: 'pie',
        name: 'Allocation',
        data: data.map((item, idx) => ({
          name: item.name,
          y: item.value,
          color: item.color || ALLOCATION_CHART_COLORS[idx % ALLOCATION_CHART_COLORS.length],
        })),
      },
    ],
  };

  return (
    <div className="w-full">
      <HighchartsReact highcharts={Highcharts} options={options} ref={chartRef} />
    </div>
  );
}

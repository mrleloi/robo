import { useEffect, useRef, useState } from 'react';

import { ALLOCATION_PIE_OPTIONS } from '@/utils/portfolioChartUtils';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface PieChartData {
  name: string;
  value: number;
  color: string;
  [key: string]: string | number;
}

interface PieChartProps {
  data: PieChartData[];
}

export default function PieChart({ data }: PieChartProps) {
  const chartRef = useRef<HighchartsReact.RefObject>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const options: Highcharts.Options = {
    ...ALLOCATION_PIE_OPTIONS,
    chart: {
      ...ALLOCATION_PIE_OPTIONS.chart,
      height: isMobile ? 200 : 300,
    },
    tooltip: {
      ...ALLOCATION_PIE_OPTIONS.tooltip,
      style: {
        fontSize: isMobile ? '10px' : '12px',
      },
    },
    plotOptions: {
      pie: {
        ...(ALLOCATION_PIE_OPTIONS.plotOptions?.pie as Highcharts.PlotPieOptions),
        center: ['50%', '50%'],
        dataLabels: {
          ...((ALLOCATION_PIE_OPTIONS.plotOptions?.pie as Highcharts.PlotPieOptions)
            ?.dataLabels as Highcharts.DataLabelsOptions),
          distance: isMobile ? 10 : 20,
          style: {
            ...(
              (ALLOCATION_PIE_OPTIONS.plotOptions?.pie as Highcharts.PlotPieOptions)
                ?.dataLabels as Highcharts.DataLabelsOptions
            )?.style,
            fontSize: isMobile ? '10px' : '14px',
          },
        },
      },
    },
    series: [
      {
        type: 'pie',
        name: 'Allocation',
        data: data.map((item) => ({
          name: item.name,
          y: item.value,
          color: item.color,
        })),
      },
    ],
  };

  return (
    <div className="flex items-center justify-center mb-4 md:mb-6">
      <div className="w-full max-w-2xl mx-auto">
        <HighchartsReact highcharts={Highcharts} options={options} ref={chartRef} />
      </div>
    </div>
  );
}

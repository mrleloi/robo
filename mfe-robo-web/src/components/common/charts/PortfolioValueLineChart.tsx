import { useEffect, useRef, useState } from 'react';

import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartDataPoint {
  date: string;
  value: number;
}

interface PortfolioValueLineChartProps {
  data: ChartDataPoint[];
  selectedAccount: string;
}

export default function PortfolioValueLineChart({
  data,
  selectedAccount,
}: PortfolioValueLineChartProps) {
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
    chart: {
      type: 'line',
      height: isMobile ? 256 : 320,
      backgroundColor: 'transparent',
    },
    title: {
      text: '',
    },
    credits: {
      enabled: false,
    },
    xAxis: {
      categories: data.map((item) => item.date),
      labels: {
        rotation: -45,
        style: {
          fontSize: '10px',
          color: '#6b7280',
        },
      },
      lineColor: '#e5e7eb',
      tickColor: '#e5e7eb',
    },
    yAxis: {
      title: {
        text: "NAV ('000s)",
        style: {
          fontSize: '10px',
          color: '#6b7280',
          fontWeight: '500',
        },
      },
      labels: {
        // eslint-disable-next-line react-hooks/unsupported-syntax
        formatter(this: Highcharts.AxisLabelsFormatterContextObject) {
          // NOSONAR
          return `${((this.value as number) / 1000).toFixed(0)}`; // NOSONAR
        },
        style: {
          fontSize: '10px',
          color: '#6b7280',
        },
      },
      gridLineColor: '#e5e7eb',
      gridLineDashStyle: 'Dash',
    },
    tooltip: {
      formatter(this: Highcharts.Point) {
        // NOSONAR
        return `<b>${this.x}</b><br/>${selectedAccount}: <b>SGD ${(this.y as number).toLocaleString(
          // NOSONAR
          'en-US',
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          },
        )}</b>`;
      },
      backgroundColor: '#fff',
      borderColor: '#e5e7eb',
      borderRadius: 6,
      style: {
        fontSize: isMobile ? '10px' : '12px',
      },
    },
    plotOptions: {
      line: {
        marker: {
          enabled: true,
          radius: 3,
          fillColor: '#3b82f6',
        },
        states: {
          hover: {
            lineWidthPlus: 0,
          },
        },
      },
    },
    series: [
      {
        type: 'line',
        name: selectedAccount,
        data: data.map((item) => item.value),
        color: '#3b82f6',
        lineWidth: 2,
      },
    ],
    legend: {
      enabled: false,
    },
  };

  return (
    <div className="p-3 md:p-6">
      <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4">
        Month End Portfolio Valuation
      </h3>
      <div className="h-64 md:h-80">
        <HighchartsReact highcharts={Highcharts} options={options} ref={chartRef} />
      </div>
    </div>
  );
}

import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface AllocationChartProps {
  readonly data: { name: string; weight: number }[];
}

const ALLOCATION_CHART_COLORS = [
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

export function AllocationChart({ data }: AllocationChartProps) {
  if (!data || data.length === 0) {
    return <p className="text-default-400 text-center py-8">No allocation data</p>;
  }

  const options: Highcharts.Options = {
    chart: {
      type: 'pie',
      backgroundColor: 'transparent',
      height: 300,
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
    series: [
      {
        type: 'pie',
        name: 'Allocation',
        data: data.map((item, index) => ({
          name: item.name,
          y: item.weight,
          color: ALLOCATION_CHART_COLORS[index % ALLOCATION_CHART_COLORS.length],
        })),
      },
    ],
  };

  return (
    <div className="flex items-center justify-center">
      <div className="w-full max-w-2xl mx-auto">
        <HighchartsReact highcharts={Highcharts} options={options} />
      </div>
    </div>
  );
}

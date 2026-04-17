import { useRef, useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { Button } from '@heroui/react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { useNavigate } from 'react-router';

export default function InvestmentPlan() {
  const navigate = useNavigate();
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [returnsView, setReturnsView] = useState<'cumulative' | 'annualised'>('cumulative');
  const [oneTimeAmount, setOneTimeAmount] = useState(10000);
  const [monthlyAmount, setMonthlyAmount] = useState(10000);
  const chartRef = useRef<HighchartsReact.RefObject>(null);
  const performanceChartRef = useRef<HighchartsReact.RefObject>(null);

  const projectionYears = Array.from({ length: 31 }, (_, i) => 2025 + i);

  const calculateProjection = (returnRate: number) => {
    return projectionYears.map((_, i) => {
      const years = i;
      const futureValueOneTime = oneTimeAmount * Math.pow(1 + returnRate, years);
      const futureValueMonthly =
        (monthlyAmount * 12 * (Math.pow(1 + returnRate, years) - 1)) / returnRate;
      return Math.round(futureValueOneTime + futureValueMonthly);
    });
  };

  const calculateNetInvestments = () => {
    return projectionYears.map((_, i) => oneTimeAmount + monthlyAmount * 12 * i);
  };

  const top25Data = calculateProjection(0.0875); // 8.75% return
  const medianData = calculateProjection(0.0597); // 5.97% median return
  const netInvestmentsData = calculateNetInvestments();
  const projectedValue = top25Data[top25Data.length - 1];

  // Growth projection chart options
  const projectionChartOptions: Highcharts.Options = {
    chart: {
      type: 'line',
      height: 320,
      backgroundColor: 'transparent',
    },
    title: { text: '' },
    credits: { enabled: false },
    xAxis: {
      categories: projectionYears.map((y) => y.toString()),
      tickInterval: 5,
      labels: {
        style: { fontSize: '11px', color: '#6b7280' },
      },
      lineColor: '#e5e7eb',
    },
    yAxis: {
      title: { text: '' },
      labels: {
        // eslint-disable-next-line react-hooks/unsupported-syntax
        formatter(this: Highcharts.AxisLabelsFormatterContextObject) {
          // NOSONAR
          return `US$${((this.value as number) / 1000).toFixed(0)}K`; // NOSONAR
        },
        style: { fontSize: '11px', color: '#6b7280' },
      },
      gridLineColor: '#f3f4f6',
    },
    tooltip: {
      enabled: false,
    },
    plotOptions: {
      line: {
        marker: { enabled: false },
        lineWidth: 2,
      },
    },
    series: [
      {
        type: 'line',
        name: 'Top 25% outcome',
        data: top25Data,
        color: '#fca5a5',
        dashStyle: 'Solid',
      },
      {
        type: 'line',
        name: 'Median outcome',
        data: medianData,
        color: '#ef4444',
        dashStyle: 'Solid',
      },
      {
        type: 'line',
        name: 'Net investments',
        data: netInvestmentsData,
        color: '#1f2937',
        dashStyle: 'Dash',
      },
    ],
    legend: {
      enabled: true,
      align: 'right',
      verticalAlign: 'top',
      layout: 'vertical',
      floating: true,
      x: -15,
      y: 15,
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      borderRadius: 5,
      padding: 8,
      itemStyle: {
        fontSize: '10px',
        fontWeight: 'normal',
        color: '#4b5563',
      },
      itemMarginBottom: 3,
      symbolWidth: 15,
      symbolHeight: 2,
      labelFormatter(this: Highcharts.Point | Highcharts.Series) {
        // NOSONAR
        if (this.name === 'Top 25% outcome') {
          // NOSONAR
          return `${this.name}: <b>US$${top25Data.at(-1)?.toLocaleString()}</b>`; // NOSONAR
        } else if (this.name === 'Median outcome') {
          // NOSONAR
          return `${this.name}: <b>US$${medianData.at(-1)?.toLocaleString()}</b>`; // NOSONAR
        } else {
          return `${this.name}: <b>US$${netInvestmentsData.at(-1)?.toLocaleString()}</b>`; // NOSONAR
        }
      },
    },
  };

  // Performance chart data - mock historical data
  const getPerformanceData = () => {
    const points: number[] = [];
    let pointsCount: number;

    switch (selectedPeriod) {
      case '1y':
        pointsCount = 12;
        break;
      case '3y':
        pointsCount = 36;
        break;
      case '5y':
        pointsCount = 60;
        break;
      default: // all time (2007-2025)
        pointsCount = 228; // ~19 years
    }

    let value = 100;
    for (let i = 0; i < pointsCount; i++) {
      value *= 1 + (Math.random() * 0.04 - 0.01); // NOSONAR - Random walk for chart visualization, not security
      points.push(Math.round(value * 100) / 100);
    }
    return points;
  };

  const performanceData = getPerformanceData();

  const performanceChartOptions: Highcharts.Options = {
    chart: {
      type: 'line',
      height: 320,
      backgroundColor: 'transparent',
    },
    title: { text: '' },
    credits: { enabled: false },
    xAxis: {
      labels: {
        formatter(this: Highcharts.AxisLabelsFormatterContextObject) {
          // NOSONAR
          const index = this.value as number; // NOSONAR
          if (selectedPeriod === 'all') {
            return index % 24 === 0 ? `${2007 + Math.floor(index / 12)}` : '';
          }
          return index % 3 === 0 ? `M${index + 1}` : '';
        },
        style: { fontSize: '11px', color: '#6b7280' },
      },
      lineColor: '#e5e7eb',
    },
    yAxis: {
      title: { text: '' },
      labels: {
        formatter(this: Highcharts.AxisLabelsFormatterContextObject) {
          // NOSONAR
          return `${(this.value as number).toFixed(2)}%`; // NOSONAR
        },
        style: { fontSize: '11px', color: '#6b7280' },
      },
      gridLineColor: '#f3f4f6',
    },
    tooltip: {
      formatter(this: Highcharts.Point) {
        // NOSONAR
        return `<b>Return: ${(this.y as number).toFixed(2)}%</b>`; // NOSONAR
      },
      backgroundColor: '#fff',
      borderColor: '#e5e7eb',
      borderRadius: 8,
    },
    plotOptions: {
      line: {
        marker: { enabled: false, radius: 3, symbol: 'circle' },
        lineWidth: 2,
        states: { hover: { lineWidth: 2 } },
      },
    },
    series: [
      {
        type: 'line',
        name: 'Performance',
        data: performanceData,
        color: '#dc2626',
      },
    ],
    legend: { enabled: false },
  };

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-900 mb-6 text-left">
        Set up an investment plan for your goal
      </h2>

      <div className="mx-auto flex flex-col lg:flex-row gap-6">
        {/* Left Section - Investment Growth */}
        <div className="bg-white rounded-lg shadow p-6 lg:w-[65%]">
          <div className="mb-4">
            <h2 className="text-sm text-gray-600 mb-1">
              In 30 years, your money is projected to grow to
            </h2>
            <div className="text-3xl font-bold text-red-600">
              US$
              {projectedValue.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
              How we calculate projections
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
            </p>
          </div>

          {/* Investment Growth Chart */}
          <div className="mb-4">
            <HighchartsReact
              highcharts={Highcharts}
              options={projectionChartOptions}
              ref={chartRef}
            />
          </div>
        </div>

        {/* Right Section - Investment Details */}
        <div className="bg-white rounded-lg shadow p-6 lg:w-[35%]">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Make an investment into your USD portfolio
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            Your investment can be one-time, recurring, or both.
          </p>

          {/* Investment Type */}
          <fieldset className="mb-6 border-0 p-0 m-0">
            <legend className="block text-sm font-medium text-gray-700 mb-2">INVEST WITH</legend>
            <div className="flex gap-2">
              <button className="flex-1 px-4 py-2 bg-red-700 text-white rounded-lg font-medium">
                USD Cash
              </button>
              <button className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200">
                HKD Cash
              </button>
            </div>
          </fieldset>

          {/* One-time Investment */}
          <div className="mb-6">
            <label
              htmlFor="one-time-amount"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              ONE-TIME
            </label>
            <div className="flex items-baseline">
              <span className="text-2xl font-light text-gray-700 mr-2">US$</span>
              <input
                type="number"
                id="one-time-amount"
                value={oneTimeAmount}
                onChange={(e) => setOneTimeAmount(Math.max(0, Number(e.target.value)))}
                className="text-3xl font-light text-gray-900 border-b-2 border-gray-300 focus:border-red-600 outline-none w-full"
                min="100"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">Minimum: US$100</p>
          </div>

          {/* Monthly Recurring */}
          <div className="mb-6">
            <label
              htmlFor="monthly-amount"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              MONTHLY RECURRING
            </label>
            <div className="flex items-baseline">
              <span className="text-2xl font-light text-gray-700 mr-2">US$</span>
              <input
                type="number"
                id="monthly-amount"
                value={monthlyAmount}
                onChange={(e) => setMonthlyAmount(Math.max(0, Number(e.target.value)))}
                className="text-3xl font-light text-gray-900 border-b-2 border-gray-300 focus:border-red-600 outline-none w-full"
                min="100"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">Minimum: US$100</p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              className="w-full bg-red-700 text-white rounded-lg hover:bg-red-600 font-medium"
              onClick={() => navigate(ROUTES.OBJECTIVE.GOAL)}
            >
              Continue to review
            </Button>
            <button className="w-full flex items-center justify-center gap-2 text-gray-700 hover:text-gray-900">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Save goal and invest later
            </button>
          </div>
        </div>
      </div>

      {/* Performance Section */}
      <div className="mt-8 bg-white rounded-lg shadow p-6 lg:w-[65%]">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Performance</h2>
        <p className="text-sm text-gray-600 mb-6">Monthly returns as of Jan 2007 to Nov 2025.</p>

        {/* Time Period Selector */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setSelectedPeriod('all')}
            className={`px-6 py-2 rounded-lg font-medium ${
              selectedPeriod === 'all'
                ? 'bg-red-700 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All time
          </button>
          <button
            onClick={() => setSelectedPeriod('1y')}
            className={`px-6 py-2 rounded-lg font-medium ${
              selectedPeriod === '1y'
                ? 'bg-red-700 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            1Y
          </button>
          <button
            onClick={() => setSelectedPeriod('3y')}
            className={`px-6 py-2 rounded-lg font-medium ${
              selectedPeriod === '3y'
                ? 'bg-red-700 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            3Y
          </button>
          <button
            onClick={() => setSelectedPeriod('5y')}
            className={`px-6 py-2 rounded-lg font-medium ${
              selectedPeriod === '5y'
                ? 'bg-red-700 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            5Y
          </button>
        </div>

        {/* Performance Chart */}
        <div className="mb-8">
          <HighchartsReact
            highcharts={Highcharts}
            options={performanceChartOptions}
            ref={performanceChartRef}
          />
        </div>

        {/* Representative 12M Rolling Returns */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Representative 12M rolling returns
            </h3>
            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Average</p>
              <p className="text-2xl font-semibold text-gray-900">5.31%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Best</p>
              <p className="text-2xl font-semibold text-green-600">31.34%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Worst</p>
              <p className="text-2xl font-semibold text-red-600">-14.12%</p>
            </div>
          </div>
        </div>

        {/* Total Returns */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Total returns</h3>
            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>

          {/* Cumulative/Annualised Toggle */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setReturnsView('cumulative')}
              className={`px-6 py-2 rounded-lg font-medium ${
                returnsView === 'cumulative'
                  ? 'bg-red-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Cumulative
            </button>
            <button
              onClick={() => setReturnsView('annualised')}
              className={`px-6 py-2 rounded-lg font-medium ${
                returnsView === 'annualised'
                  ? 'bg-red-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Annualised
            </button>
          </div>

          {/* Returns Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">All time</p>
              <p className="text-xl font-semibold text-gray-900">158.62%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">YTD</p>
              <p className="text-xl font-semibold text-gray-900">8.01%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">1 month</p>
              <p className="text-xl font-semibold text-gray-900">0.47%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">6 months</p>
              <p className="text-xl font-semibold text-gray-900">5.04%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">1 year</p>
              <p className="text-xl font-semibold text-gray-900">7.65%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">3 year</p>
              <p className="text-xl font-semibold text-gray-900">25.69%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">5 year</p>
              <p className="text-xl font-semibold text-gray-900">19.04%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">10 year</p>
              <p className="text-xl font-semibold text-gray-900">53.40%</p>
            </div>
          </div>
        </div>

        {/* Distributions */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Distributions</h3>
          <div>
            <p className="text-sm text-gray-600 mb-1">1-year payout</p>
            <p className="text-2xl font-semibold text-gray-900">7.20%</p>
          </div>
        </div>
      </div>
    </div>
  );
}

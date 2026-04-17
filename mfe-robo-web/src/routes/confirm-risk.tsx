import { useRef, useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { RISK_LEVELS, type RiskLevel } from '@/data/riskLevels';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { useLocation, useNavigate } from 'react-router';

import type { SubmissionResponse } from '@/types/riskProfile';

export default function ConfirmRisk() {
  const navigate = useNavigate();
  const location = useLocation();
  const chartRef = useRef<HighchartsReact.RefObject>(null);

  const submissionResult = location.state?.result as SubmissionResponse | undefined;

  const getInitialRiskLevel = (): number => {
    if (!submissionResult?.riskProfile) return 1;

    const riskType = submissionResult.riskProfile.type?.toUpperCase();
    const level = RISK_LEVELS.find((l) => l.type === riskType);
    return level?.id ?? 1;
  };

  const [selectedLevel, setSelectedLevel] = useState<number>(getInitialRiskLevel());
  const currentRiskLevel: RiskLevel = RISK_LEVELS[selectedLevel];

  const chartOptions: Highcharts.Options = {
    chart: {
      type: 'line',
      height: 120,
      backgroundColor: 'transparent',
      spacing: [0, 0, 0, 0],
      margin: [10, 0, 10, 0],
    },
    title: {
      text: undefined,
    },
    credits: {
      enabled: false,
    },
    legend: {
      enabled: false,
    },
    xAxis: {
      visible: false,
    },
    yAxis: {
      visible: false,
      gridLineWidth: 0,
    },
    plotOptions: {
      line: {
        marker: {
          enabled: false,
        },
        lineWidth: 2,
        enableMouseTracking: false,
        states: {
          hover: {
            enabled: false,
          },
        },
      },
    },
    series: [
      {
        type: 'line',
        data: currentRiskLevel.chartData,
        color: currentRiskLevel.color,
      },
    ],
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedLevel(Number(e.target.value));
  };

  const handleContinue = () => {
    if (!submissionResult) {
      navigate(-1);
      return;
    }

    const updatedResult: SubmissionResponse = {
      ...submissionResult,
      riskProfile: submissionResult.riskProfile
        ? {
            ...submissionResult.riskProfile,
            type: currentRiskLevel.type,
            name: currentRiskLevel.name,
          }
        : {
            type: currentRiskLevel.type,
            name: currentRiskLevel.name,
            score: 0,
            isOverridden: true,
            description: currentRiskLevel.description,
          },
    };

    navigate(ROUTES.OBJECTIVE.RESULT, { state: { result: updatedResult } });
  };

  const getGradientColor = () => {
    return 'linear-gradient(to right, #22c55e 0%, #eab308 50%, #ef4444 100%)';
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Main card */}
      <div className="bg-white rounded-lg shadow-sm p-8">
        {/* Title */}
        <h1 className="text-2xl font-medium text-gray-900 mb-8">
          Let&apos;s make sure your selection is suitable for you
        </h1>

        {/* Question label */}
        <div className="mb-4">
          <p className="text-sm font-medium text-gray-900 mb-6">
            What&apos;s your investment objective for this goal?
          </p>

          {/* Slider container */}
          <div className="mb-8">
            {/* Slider labels on top */}
            <div className="flex justify-between px-1 mb-3">
              <span className="text-xs text-gray-500 font-medium">LESS RISK</span>
              <span className="text-xs text-gray-500 font-medium">MORE RISK</span>
            </div>

            {/* Range input with gradient track */}
            <div className="relative pt-1">
              {/* Gradient track background */}
              <div
                className="absolute top-1/2 left-0 right-0 h-2 rounded-full -translate-y-1/2"
                style={{ background: getGradientColor() }}
              />

              {/* Range input */}
              <input
                type="range"
                min="0"
                max="2"
                step="1"
                value={selectedLevel}
                onChange={handleSliderChange}
                className="w-full h-8 appearance-none bg-transparent cursor-pointer relative z-10"
                style={{
                  WebkitAppearance: 'none',
                }}
              />
            </div>

            {/* Custom slider thumb styles */}
            <style>{`
                      input[type='range']::-webkit-slider-thumb {
                        -webkit-appearance: none;
                        appearance: none;
                        width: 24px;
                        height: 24px;
                        border-radius: 50%;
                        background: white;
                        border: 4px solid ${currentRiskLevel.color};
                        cursor: pointer;
                        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
                      }

                      input[type='range']::-moz-range-thumb {
                        width: 24px;
                        height: 24px;
                        border-radius: 50%;
                        background: white;
                        border: 4px solid ${currentRiskLevel.color};
                        cursor: pointer;
                        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
                      }

                      input[type='range']:focus {
                        outline: none;
                      }
                    `}</style>
          </div>
        </div>

        {/* Risk level info card */}
        <div className="border border-gray-200 rounded-lg p-6 mb-6">
          {/* Badge with risk level name */}
          <div className="flex items-center justify-between mb-4">
            <div
              className="inline-block px-3 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: currentRiskLevel.color }}
            >
              {currentRiskLevel.name}
            </div>
          </div>

          {/* Title and description */}
          <h2 className="text-xl font-semibold text-gray-900 mb-1">{currentRiskLevel.title}</h2>
          <p className="text-gray-600 mb-6">{currentRiskLevel.description}</p>

          {/* Chart */}
          <div className="mb-6">
            <HighchartsReact highcharts={Highcharts} options={chartOptions} ref={chartRef} />
          </div>

          {/* Characteristics */}
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <svg
                className="w-5 h-5 text-gray-400 shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-sm text-gray-700">{currentRiskLevel.lossTolerance}</span>
            </div>

            <div className="flex items-start gap-2">
              <svg
                className="w-5 h-5 text-gray-400 shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                <path
                  fillRule="evenodd"
                  d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-sm text-gray-700">{currentRiskLevel.goalSuitability}</span>
            </div>
          </div>
        </div>

        {/* Continue button */}
        <button
          onClick={handleContinue}
          className="w-full py-3 bg-red-700 text-white rounded-lg font-semibold hover:bg-red-600 transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';

import type { PortfolioDetail } from '@/apis/portfolio';
import { getPortfolioData } from '@/data/portfolioData';
import {
  portfolioDetailsToAssetAllocation,
  portfolioDetailsToEquityBreakdown,
  portfolioDetailsToTableData,
} from '@/utils/portfolioChartUtils';
import { Button } from '@heroui/react';

import { SortIcon } from '@/components/common/tables';
import { PortfolioCharts } from '@/components/features/goal';

interface PortfolioRecommendationProps {
  acceptRecommendation: string;
  onAcceptChange: (value: string) => void;
  onSelectPortfolio: (strategy: string) => void;
  onPrevious: () => void;
  isEditMode: boolean;
  currentPortfolio: string;
  portfolioDetails?: PortfolioDetail[];
}

export default function PortfolioRecommendation({
  acceptRecommendation,
  onAcceptChange,
  onSelectPortfolio,
  onPrevious,
  isEditMode,
  currentPortfolio,
  portfolioDetails,
}: PortfolioRecommendationProps) {
  // Track if user has manually changed strategy
  const [hasManualChange, setHasManualChange] = useState(false);
  const [manualStrategy, setManualStrategy] = useState<string>('');

  const [sortConfig, setSortConfig] = useState<{
    key: 'name' | 'assetClass' | 'allocation';
    direction: 'asc' | 'desc';
  } | null>(null);

  const selectedStrategy = hasManualChange ? manualStrategy : currentPortfolio || 'aggressive';
  const staticPortfolioData = getPortfolioData(selectedStrategy);

  // Use real portfolio details when available, fall back to static data
  const hasRealData = portfolioDetails && portfolioDetails.length > 0;
  const portfolioData = hasRealData
    ? {
        ...staticPortfolioData,
        assetAllocation: portfolioDetailsToAssetAllocation(portfolioDetails),
        equity: portfolioDetailsToEquityBreakdown(portfolioDetails),
        table: portfolioDetailsToTableData(portfolioDetails),
      }
    : staticPortfolioData;

  const handleStrategyChange = (strategy: string) => {
    setHasManualChange(true);
    setManualStrategy(strategy);
  };

  const handleSort = (key: 'name' | 'assetClass' | 'allocation') => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortedTableData = () => {
    const data = [...portfolioData.table];
    if (!sortConfig) return data;

    return data.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (sortConfig.key === 'allocation') {
        const aNum = parseFloat(aValue);
        const bNum = parseFloat(bValue);
        return sortConfig.direction === 'asc' ? aNum - bNum : bNum - aNum;
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  return (
    <div className="space-y-5 text-sm text-left">
      <style>{`
        input[type="radio"]:checked {
          accent-color: #C8102E;
        }
        input[type="radio"] {
          accent-color: #C8102E;
        }
      `}</style>

      <div className="space-y-4">
        <h3 className="font-semibold text-base">
          Your Recommended Portfolio Strategy is -{' '}
          <span className="text-lg">{portfolioData.title}</span>
        </h3>

        <div className="space-y-3">
          <p>
            <span className="font-semibold">{portfolioData.title}:</span>{' '}
            {portfolioData.description}
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-normal text-gray-800">
            Do you wish to accept the recommended portfolio? I wish to select the new portfolio.
          </p>
          <div className="space-y-2">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="acceptRecommendation"
                value="accept"
                checked={acceptRecommendation === 'accept'}
                onChange={(e) => {
                  onAcceptChange(e.target.value);
                  handleStrategyChange('aggressive');
                }}
                disabled={!isEditMode}
                className="mt-0.5 w-4 h-4"
              />
              <span className="text-sm">
                I Accept the recommendation, I wish to select the new portfolio
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="acceptRecommendation"
                value="not-accept"
                checked={acceptRecommendation === 'not-accept'}
                onChange={(e) => onAcceptChange(e.target.value)}
                disabled={!isEditMode}
                className="mt-0.5 w-4 h-4"
              />
              <span className="text-sm">
                I do not accept the recommendation, I wish to select the new portfolio.
              </span>
            </label>
          </div>
        </div>

        {acceptRecommendation === 'not-accept' && (
          <div className="space-y-3 pl-6">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="alternativeStrategy"
                value="aggressive"
                checked={selectedStrategy === 'aggressive'}
                onChange={(e) => handleStrategyChange(e.target.value)}
                disabled={!isEditMode}
                className="mt-0.5 w-4 h-4"
                aria-label="Aggressive strategy"
              />
              <div>
                <p className="text-sm font-semibold">Aggressive:</p>
                <p className="text-sm">
                  An aggressive portfolio is designed to maximise long term returns. While having
                  the highest potential returns, an aggressive portfolio may experience major
                  fluctuations in value as it absorbs market shocks and high risk events.
                  Statistically, such a portfolio could increase or decrease in value by 16% on an
                  average year, and increase or decrease by over 20% for a period of one year once
                  every 20 years.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="alternativeStrategy"
                value="moderate"
                checked={selectedStrategy === 'moderate'}
                onChange={(e) => handleStrategyChange(e.target.value)}
                disabled={!isEditMode}
                className="mt-0.5 w-4 h-4"
                aria-label="Moderate strategy"
              />
              <div>
                <p className="text-sm font-semibold">Moderate:</p>
                <p className="text-sm">
                  A moderate portfolio is designed for a balance between growth and stability. It is
                  most useful for investors who may require liquidity in the next set to 15 years
                  rather than over 10 years will still be subject to ongoing market volatility
                  compared to a 100% stock portfolio. This portfolio will have a portion of the
                  portfolio in bonds, which are less volatile than stocks. Statistically, such a
                  portfolio could increase or decrease in value by 12% on an average year, are
                  increase or decrease in value by over 20% over a period of one year once every 20
                  years.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="alternativeStrategy"
                value="conservative"
                checked={selectedStrategy === 'conservative'}
                onChange={(e) => handleStrategyChange(e.target.value)}
                disabled={!isEditMode}
                aria-label="Conservative strategy"
                className="mt-0.5 w-4 h-4"
              />
              <div>
                <p className="text-sm font-semibold">Conservative:</p>
                <p className="text-sm">
                  A conservative portfolio is designed for stability and reduced volatility. It is
                  most useful for investors who may require liquidity in the next set to 10 years
                  rather than over 10 years will still be subject to ongoing market volatility
                  compared to a 100% stock portfolio. This portfolio will have a significant portion
                  of the portfolio in bonds, which are less volatile than stocks. Statistically,
                  such a portfolio could increase or decrease in value by 7% on an average year, are
                  increase or decrease in value by over 15% over a period of one year once every 20
                  years.
                </p>
              </div>
            </label>
          </div>
        )}

        {/* Model Portfolio Section */}
        <div className="space-y-4 pt-4">
          <h3 className="font-semibold text-base">
            Model Portfolio for Portfolio Strategy -{' '}
            <span className="text-lg">{portfolioData.title}</span>
          </h3>

          {/* Charts */}
          <PortfolioCharts portfolioData={portfolioData} />

          {/* Table - Match accounts table styling */}
          <div className="overflow-x-auto pt-6">
            <table className="w-full text-sm">
              <thead className="bg-[#4F6971] text-white">
                <tr>
                  <th className="px-3 py-3 text-center w-12 font-semibold">#</th>
                  <th
                    className="px-4 py-3 text-left font-semibold cursor-pointer hover:bg-[#5a7a82]"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center justify-start">
                      Name
                      <SortIcon field="name" sortConfig={sortConfig} />
                    </div>
                  </th>
                  <th
                    className="px-4 py-3 text-left font-semibold cursor-pointer hover:bg-[#5a7a82]"
                    onClick={() => handleSort('assetClass')}
                  >
                    <div className="flex items-center justify-start">
                      Asset Class
                      <SortIcon field="assetClass" sortConfig={sortConfig} />
                    </div>
                  </th>
                  <th
                    className="px-4 py-3 text-left font-semibold cursor-pointer hover:bg-[#5a7a82]"
                    onClick={() => handleSort('allocation')}
                  >
                    <div className="flex items-center justify-start">
                      Allocation(%)
                      <SortIcon field="allocation" sortConfig={sortConfig} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {getSortedTableData().map((row, index) => (
                  <tr
                    key={index}
                    className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-gray-100 transition-colors`}
                  >
                    <td className="px-3 py-3 text-center">
                      <span className="inline-block w-3 h-3 rounded-full bg-green-500"></span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{row.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{row.assetClass}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{row.allocation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Previous and Select this portfolio buttons */}
          <div className="flex justify-items-start gap-3 pt-6">
            <Button
              type="button"
              onClick={onPrevious}
              className="px-6 py-2 text-sm bg-[#C8102E] text-white rounded hover:bg-[#A00D25] transition-colors"
            >
              Previous
            </Button>
            <Button
              type="button"
              onClick={() => onSelectPortfolio(selectedStrategy)}
              className="px-8 py-2 text-sm bg-[#C8102E] text-white rounded hover:bg-[#A00D25] transition-colors"
            >
              Select this portfolio
            </Button>
          </div>

          {/* Disclaimer */}
          <div className="pt-4 border-t mt-6">
            <h2 className="font-semibold text-xl mb-3">Disclaimer:</h2>
            <div className="text-md space-y-3 text-gray-700 leading-relaxed">
              <p>
                The portfolio shown is a recommended portfolio allocation upon your initial
                investment or next rebalancing date. Your portfolio allocation may change over time
                due to market fluctuations and the need for adjustments to expected returns,
                expected volatilities, correlations, other assumptions or factors, or changes to the
                algorithm used to determine a suitable risk level, as determined by and at the
                discretion of UOB Kay Hian Pte Ltd.
              </p>
              <p>
                Your investment funds will be managed according to your stated financial objectives
                and risk tolerance. It does not take into consideration your financial situation and
                particular needs, including your employment status, financial situation, investment
                experience, investment objectives, financial commitments, current investment
                portfolio or risk tolerance. Limited investment portfolio or fund management
                service. If you choose not to obtain advice from a financial adviser, you should
                assess and consider whether the service is suitable for you before proceeding to
                invest and we do not offer any advice in this regard.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

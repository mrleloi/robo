import { useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { Button } from '@heroui/react';
import { useNavigate } from 'react-router';

interface Fund {
  id: string;
  name: string;
  code: string;
  category: string;
  tags: string[];
  returns1Y: string;
  returns3Y: string;
  payout1Y: string;
  riskRating: number;
  fundFees: string;
  selected: boolean;
}

const mockFunds: Fund[] = [
  {
    id: '1',
    name: 'Franklin Gold and Precious Metals Fund',
    code: 'LU0496367417',
    category: 'Equity funds',
    tags: ['Commodities', 'Global', 'USD Cash', 'Accumulating'],
    returns1Y: '139.45%',
    returns3Y: '46.87%',
    payout1Y: '-',
    riskRating: 4,
    fundFees: '1.09%',
    selected: false,
  },
  {
    id: '2',
    name: 'Neuberger Berman Next Generation Connectivity Fund USD-Hedged',
    code: 'IE00BMPRXN33',
    category: 'Equity funds',
    tags: ['Equities', 'Technology', 'Global', 'USD Cash', 'Accumulating'],
    returns1Y: '38.94%',
    returns3Y: '32.84%',
    payout1Y: '-',
    riskRating: 4,
    fundFees: '0.97%',
    selected: false,
  },
  {
    id: '3',
    name: 'Janus Henderson Horizon Global Technology Leaders Fund',
    code: 'LU0070992663',
    category: 'Equity funds',
    tags: ['Equities', 'Technology', 'Global', 'USD Cash', 'Accumulating'],
    returns1Y: '24.78%',
    returns3Y: '32.80%',
    payout1Y: '-',
    riskRating: 4,
    fundFees: '1.15%',
    selected: false,
  },
];

export default function BrowseFunds() {
  const navigate = useNavigate();
  const [funds, setFunds] = useState<Fund[]>(mockFunds);
  const [searchQuery, setSearchQuery] = useState('');
  const [fundingSource, setFundingSource] = useState('USD Cash');
  const [assetClass, setAssetClass] = useState('All');
  const [sortBy, setSortBy] = useState('3Y return');
  const [showOnlySelected, setShowOnlySelected] = useState(false);

  const selectedCount = funds.filter((f) => f.selected).length;

  const toggleFundSelection = (fundId: string) => {
    setFunds(
      funds.map((fund) => (fund.id === fundId ? { ...fund, selected: !fund.selected } : fund)),
    );
  };

  const displayFunds = showOnlySelected ? funds.filter((f) => f.selected) : funds;

  return (
    <div className="max-w-[1400px] mx-auto">
      {/* Title */}
      <h2 className="text-4xl font-semibold text-gray-900 mb-8 text-left">
        Browse and select up to 12 funds
      </h2>

      {/* Search and Filters Row */}
      <div className="flex mb-6">
        {/* Search - 50% */}
        <div className="w-[50%]">
          <label
            htmlFor="fund-search"
            className="block text-xs text-gray-600 mb-1.5 font-medium invisible"
          >
            Search
          </label>
          <input
            type="text"
            id="fund-search"
            placeholder="Search fund by ISIN, fund name, fund manager or keywords"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-l text-sm focus:outline-none focus:border-gray-400"
          />
        </div>

        {/* Funding source - 20% */}
        <div className="w-[20%]">
          <label
            htmlFor="funding-source"
            className="block text-xs text-gray-600 mb-1.5 font-medium"
          >
            Funding source
          </label>
          <div className="relative">
            <select
              id="funding-source"
              value={fundingSource}
              onChange={(e) => setFundingSource(e.target.value)}
              className="w-full px-3 py-2.5 pr-10 border-y border-r border-gray-300 text-sm appearance-none bg-white focus:outline-none focus:border-gray-400"
            >
              <option value="USD Cash">🇺🇸 USD Cash</option>
              <option value="HKD Cash">HKD Cash</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg
                className="w-4 h-4 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Asset class + Search icon - 30% */}
        <div className="w-[30%] flex">
          <div className="flex-1">
            <label htmlFor="asset-class" className="block text-xs text-gray-600 mb-1.5 font-medium">
              Asset class
            </label>
            <div className="relative">
              <select
                id="asset-class"
                value={assetClass}
                onChange={(e) => setAssetClass(e.target.value)}
                className="w-full px-3 py-2.5 pr-10 border-y border-r border-gray-300 text-sm appearance-none bg-white focus:outline-none focus:border-gray-400"
              >
                <option value="All">All</option>
                <option value="Equity">Equity</option>
                <option value="Fixed Income">Fixed Income</option>
                <option value="Mixed Assets">Mixed Assets</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg
                  className="w-4 h-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          </div>
          <button className="px-4 py-2.5 border border-gray-300 rounded-r hover:bg-gray-50 self-end">
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Action buttons row */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => setShowOnlySelected(!showOnlySelected)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
          <span className="text-gray-700">
            Show selected funds{selectedCount > 0 && ` ${selectedCount}`}
          </span>
        </button>
        <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 text-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
          <span className="text-gray-700">Filters</span>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Sort by:</span>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="pl-3 pr-8 py-1.5 border border-gray-300 rounded text-sm appearance-none bg-white focus:outline-none focus:border-gray-400"
            >
              <option value="3Y return">3Y return</option>
              <option value="1Y return">1Y return</option>
              <option value="Fund name">Fund name</option>
              <option value="Risk rating">Risk rating</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg
                className="w-4 h-4 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="mb-6">
        <p className="text-left text-sm text-gray-600">167 funds</p>
      </div>

      {/* Fund List */}
      <div className="space-y-3">
        {/* Section Title */}
        <h3 className="text-left text-xl font-semibold text-gray-900 pb-3 border-b border-gray-200">
          Equity funds
        </h3>

        {displayFunds.map((fund) => (
          <div
            key={fund.id}
            className="p-4 rounded-lg hover:bg-gray-50 transition-colors border-b border-gray-200"
          >
            <div className="flex items-center gap-6">
              {/* Add button - Left */}
              <button
                onClick={() => toggleFundSelection(fund.id)}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  fund.selected
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'border border-gray-300 hover:border-red-600 text-gray-400 hover:text-red-600'
                }`}
              >
                {fund.selected ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                )}
              </button>

              {/* Left section - Fund info and tags */}
              <div className="flex-1">
                <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                  <span className="text-xs px-2 py-0.5 rounded bg-gray-50 text-gray-700">
                    {fund.category}
                  </span>
                  {fund.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2 py-0.5 rounded bg-gray-50 text-gray-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <h4 className="font-semibold text-red-900 text-lg text-left">{fund.name}</h4>
                <p className="mt-2 text-sm text-gray-600 text-left">{fund.code}</p>
              </div>

              {/* Right section - Metrics */}
              <div className="flex items-center gap-8">
                <div className="text-center">
                  <p className="text-base font-semibold text-gray-900">{fund.returns1Y}</p>
                  <p className="text-xs text-gray-500">1Y Ann.</p>
                </div>
                <div className="text-center">
                  <p className="text-base font-semibold text-gray-900">{fund.returns3Y}</p>
                  <p className="text-xs text-gray-500">3Y Ann.</p>
                </div>
                <div className="text-center">
                  <p className="text-base font-semibold text-gray-900">{fund.payout1Y}</p>
                  <p className="text-xs text-gray-500">1-year payout</p>
                </div>
                <div className="text-center w-20">
                  <div className="relative w-full h-2 mb-1 rounded-full overflow-hidden">
                    {/* Gradient background */}
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background:
                          'linear-gradient(to right, #22c55e 0%, #eab308 50%, #ef4444 100%)',
                      }}
                    />
                    {/* Progress overlay */}
                    <div
                      className="absolute inset-0 bg-gray-200 rounded-full transition-all"
                      style={{
                        left: `${(fund.riskRating / 7) * 100}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">Risk rating</p>
                </div>
                <div className="text-center">
                  <p className="text-base font-semibold text-gray-900">{fund.fundFees}</p>
                  <p className="text-xs text-gray-500">Fund fees after Cashback</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Continue button */}
      <div className="mt-6 flex justify-end">
        <Button
          onClick={() => navigate(ROUTES.OBJECTIVE.RESULT)}
          className="px-8 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
        >
          Continue
        </Button>
      </div>
    </div>
  );
}

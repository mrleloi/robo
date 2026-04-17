import { ROUTES } from '@/constants/routes';
import { Button } from '@heroui/react';
import { useNavigate } from 'react-router';

import FundsList from '@/components/features/FundsList';
import PortfolioDonutChart from '@/components/features/PortfolioDonutChart';

const mockFunds = [
  {
    id: '1',
    name: 'PineBridge Asia Pacific Investment Grade Bond Fund (Dist.) (Dist.)',
    code: 'IE00BF4G6Y90',
    allocation: 4,
    category: 'Fixed Income',
    tags: ['Fixed Income', 'Investment grade', 'Asia', 'USD Cash', 'Distributing'],
    rating: 4,
  },
  {
    id: '2',
    name: 'PineBridge US Large Cap Research Enhanced Fund',
    code: 'IE00BFSOBXT1',
    allocation: 6,
    category: 'Equity',
    tags: ['Equity', 'US', 'USD Cash', 'Accumulating'],
    rating: 3,
  },
  {
    id: '3',
    name: 'Neuberger Berman Strategic Income Fund (Dist.)',
    code: 'IE00BTFRHY61',
    allocation: 10,
    category: 'Fixed Income',
    tags: ['Fixed Income', 'Investment grade', 'US', 'USD Cash', 'Distributing'],
    rating: 5,
  },
  {
    id: '4',
    name: 'PIMCO GIS Income Fund (Dist.) )',
    code: 'IE00BLBSQF78',
    allocation: 18,
    category: 'Fixed Income',
    tags: ['Fixed Income', 'Investment grade', 'Global', 'USD Cash', 'Distributing'],
    rating: 4,
  },
  {
    id: '5',
    name: 'J.P. Morgan Emerging Market Debt Fund (Dist.)',
    code: 'IE00B64M8Q73',
    allocation: 6,
    category: 'Fixed Income',
    tags: ['Fixed Income', 'Investment grade', 'Emerging markets', 'USD Cash', 'Distributing'],
    rating: 3,
  },
];

const portfolioData = [
  { name: 'Fixed Income', value: 40, color: '#dc2626' },
  { name: 'Equities', value: 40, color: '#ef4444' },
  { name: 'Other', value: 20, color: '#fca5a5' },
];

export default function Result() {
  const navigate = useNavigate();

  return (
    <>
      <h2 className="text-4xl font-semibold text-gray-900 text-left mb-4">
        Allocate funds to build your portfolio
      </h2>
      <div className="mx-auto flex flex-row gap-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center w-[65%]">
          <div className="flex flex-row items-start mb-6 justify-between border-b pb-4">
            <text className="text-lg font-medium text-gray-800 mb-2">Allocate funds</text>
            <div className="flex gap-4">
              <Button
                onClick={() => navigate(ROUTES.OBJECTIVE.BROWSE_FUNDS)}
                className="rounded text-lg font-medium text-red-800 mb-2"
              >
                Add funds
              </Button>
              <Button className="rounded text-lg font-medium text-gray-800 mb-2">
                Remove funds
              </Button>
            </div>
          </div>

          <div className="mb-6">
            <FundsList funds={mockFunds} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-lg p-6 w-[35%]">
          {/* Your portfolio section */}
          <div className="mb-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Your portfolio</h3>
              <PortfolioDonutChart data={portfolioData} />
            </div>

            {/* Representative returns */}
            <div className="mb-4">
              <div className="flex items-center gap-1 mb-2">
                <h4 className="text-sm font-semibold text-gray-900">
                  Representative 12M rolling returns
                </h4>
                <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Bond</span>
                  <span className="font-medium text-gray-900">5.97%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Best</span>
                  <span className="font-medium text-green-600">32.01%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Worst</span>
                  <span className="font-medium text-red-600">-22.31%</span>
                </div>
              </div>
            </div>

            {/* 3-year payout */}
            <div className="mb-6 pb-6 border-b border-gray-200">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">3-year payout</span>
                <span className="font-medium text-gray-900">4.71%</span>
              </div>
            </div>

            {/* Suitability analysis */}
            <div className="mb-6">
              <div className="flex items-center gap-1 mb-3">
                <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <h4 className="text-sm font-semibold text-gray-900">Suitability analysis</h4>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <svg
                    className="w-5 h-5 text-red-600 shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="text-sm text-gray-700 flex-1">
                    Suitable for your portfolio strategy
                  </span>
                  <svg
                    className="w-4 h-4 text-gray-400"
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

                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <svg
                    className="w-5 h-5 text-red-600 shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="text-sm text-gray-700 flex-1">
                    Suitable for your investment objective
                  </span>
                  <svg
                    className="w-4 h-4 text-gray-400"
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

            {/* Continue button */}
            <Button
              className="w-full bg-red-700 text-white rounded-lg hover:bg-red-600 font-medium"
              onClick={() => navigate(ROUTES.OBJECTIVE.INVESTMENT_PLAN)}
            >
              Continue
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

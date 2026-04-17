interface Fund {
  id: string;
  name: string;
  code: string;
  allocation: number;
  amount?: number;
  category: string;
  tags: string[];
  return?: number;
}

interface FundsListProps {
  funds: Fund[];
  totalAmount?: number;
  onAllocationChange?: (fundId: string, newAllocation: number) => void;
}

export default function FundsList({ funds, onAllocationChange }: FundsListProps) {
  const handleSliderChange = (fundId: string, value: number) => {
    if (onAllocationChange) {
      onAllocationChange(fundId, value);
    }
  };

  return (
    <div className="space-y-3">
      {funds.length === 0 ? (
        <div className="text-center py-8 text-gray-500">No funds allocated yet</div>
      ) : (
        <div className="space-y-4">
          {funds.map((fund) => (
            <div
              key={fund.id}
              className="p-4 rounded-lg hover:bg-gray-50 transition-colors border-b border-gray-200"
            >
              <div className="flex items-center gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 mb-2 flex-wrap">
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

                <div className="w-[35%] flex flex-row justify-center gap-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex flex-col mt-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={fund.allocation}
                        onChange={(e) => handleSliderChange(fund.id, Number(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                        style={{
                          background: `linear-gradient(to right, 
                            #22c55e 0%, 
                            #eab308 50%, 
                            #ef4444 100%)`,
                        }}
                      />
                      <div className="flex justify-center text-xs text-gray-500 mt-1">
                        <span className="text-sm text-gray-600">Risk rating</span>
                      </div>
                    </div>
                  </div>
                  <div className="border border-gray-300 w-14 h-12 flex items-center justify-center gap-1 px-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={fund.allocation}
                      onChange={(e) => handleSliderChange(fund.id, Number(e.target.value))}
                      className="w-5 text-center text-lg font-bold text-primary bg-transparent border-none focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="text-lg font-bold text-primary">%</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {funds.length > 0 && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-medium text-gray-700">Total Allocation</h2>
            <span className="text-lg font-bold text-primary">
              {funds.reduce((sum, fund) => sum + fund.allocation, 0)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

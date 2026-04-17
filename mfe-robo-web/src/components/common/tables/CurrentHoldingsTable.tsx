import type { HoldingItem } from '@/types/holdings';

import DataTable, { type Column } from './DataTable';

interface CurrentHoldingsTableProps {
  data: HoldingItem[];
}

export default function CurrentHoldingsTable({ data }: CurrentHoldingsTableProps) {
  const grandTotal = data.reduce((sum, row) => sum + (row.marketValue ?? 0), 0);

  const columns: Column<HoldingItem>[] = [
    { key: 'instrumentSymbol', label: 'Symbol', align: 'left' },
    { key: 'instrumentName', label: 'Name', align: 'left' },
    { key: 'assetClass', label: 'Asset Class', align: 'left' },
    { key: 'market', label: 'Market', align: 'left' },
    { key: 'quantity', label: 'Quantity', align: 'right' },
    {
      key: 'averageCost',
      label: 'Avg Cost',
      align: 'right',
      render: (value) => (typeof value === 'number' ? value.toFixed(2) : '—'),
    },
    {
      key: 'marketValue',
      label: 'Market Value (SGD)',
      align: 'right',
      render: (value) =>
        typeof value === 'number'
          ? value.toLocaleString('en-SG', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : '—',
    },
    {
      key: 'unrealizedPL',
      label: 'P&L',
      align: 'right',
      render: (value) => {
        if (typeof value !== 'number') return '—';
        const formatted = value.toLocaleString('en-SG', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        return value >= 0 ? `+${formatted}` : formatted;
      },
    },
    {
      key: 'weight',
      label: 'Weight (%)',
      align: 'right',
      render: (value) => (typeof value === 'number' ? value.toFixed(1) : '—'),
    },
  ];

  const footerContent = (
    <tr>
      <td
        className="px-3 md:px-4 py-3 text-xs md:text-sm font-semibold text-gray-800 text-left"
        colSpan={6}
      >
        Grand Total
      </td>
      <td className="px-3 md:px-4 py-3 text-xs md:text-sm font-semibold text-gray-800 text-right">
        {grandTotal.toLocaleString('en-SG', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </td>
      <td className="px-3 md:px-4 py-3"></td>
      <td className="px-3 md:px-4 py-3"></td>
    </tr>
  );

  return (
    <DataTable<HoldingItem>
      data={data}
      columns={columns}
      variant="with-indicator"
      showFooter={true}
      footerContent={footerContent}
      minWidth="900px"
    />
  );
}

import type { ValuationPoint } from '@/types/holdings';

import DataTable, { type Column } from './DataTable';

interface MonthlyPortfolioTableProps {
  data: ValuationPoint[];
  accountId?: string;
}

export default function MonthlyPortfolioTable({
  data,
  accountId,
}: Readonly<MonthlyPortfolioTableProps>) {
  const columns: Column<ValuationPoint>[] = [
    ...(accountId
      ? [
          {
            key: 'date' as keyof ValuationPoint,
            label: 'Account No',
            align: 'left' as const,
            render: () => accountId,
          },
        ]
      : []),
    {
      key: 'date',
      label: 'Date',
      align: 'left',
      render: (value) =>
        value
          ? new Date(value as string).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })
          : '',
    },
    {
      key: 'totalValue',
      label: 'Portfolio Value (SGD)',
      align: 'right',
      render: (value) =>
        typeof value === 'number'
          ? value.toLocaleString('en-SG', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : '',
    },
  ];

  return (
    <DataTable<ValuationPoint>
      data={data}
      columns={columns}
      variant="with-indicator"
      minWidth="600px"
    />
  );
}

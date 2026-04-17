import { Card, CardContent } from '@heroui/react';
import { Banknote, Briefcase, CircleDollarSign } from 'lucide-react';

import { LoadingState } from '../../../core/components/LoadingState';
import type { AccountBalance } from '../types/holdings.types';

const formatCurrency = (value: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);

interface BalanceSummaryCardProps {
  readonly balance: AccountBalance | undefined;
  readonly isLoading: boolean;
}

export function BalanceSummaryCard({ balance, isLoading }: BalanceSummaryCardProps) {
  if (isLoading) {
    return <LoadingState type="card" count={3} />;
  }

  if (!balance) {
    return <p className="text-default-500">Balance information is not available.</p>;
  }

  const cards = [
    {
      label: 'Cash Balance',
      value: formatCurrency(balance.cashBalance, balance.currency),
      icon: <Banknote size={20} />,
    },
    {
      label: 'Portfolio Value',
      value: formatCurrency(balance.portfolioValue, balance.currency),
      icon: <Briefcase size={20} />,
    },
    {
      label: 'Total Value',
      value: formatCurrency(balance.totalValue, balance.currency),
      icon: <CircleDollarSign size={20} />,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card) => (
        <Card key={card.label} className="shadow-sm">
          <CardContent className="flex flex-row items-center gap-4 p-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary">
              {card.icon}
            </div>
            <div>
              <p className="text-sm text-default-500">{card.label}</p>
              <p className="text-xl font-semibold">{card.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

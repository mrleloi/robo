import type { ReactNode } from 'react';

import { Card, CardContent, Skeleton } from '@heroui/react';

interface StatCardProps {
  readonly title: string;
  readonly value: string | number;
  readonly icon: ReactNode;
  readonly description?: string;
  readonly color?: 'primary' | 'success' | 'warning' | 'danger';
  readonly isLoading?: boolean;
}

export function StatCard({
  title,
  value,
  icon,
  description,
  color = 'primary',
  isLoading,
}: StatCardProps) {
  const colorClasses = {
    primary: 'text-primary bg-primary/10',
    success: 'text-success bg-success/10',
    warning: 'text-warning bg-warning/10',
    danger: 'text-danger bg-danger/10',
  };

  return (
    <Card>
      <CardContent className="flex flex-row items-center gap-4 p-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>{icon}</div>
        <div>
          <p className="text-sm text-default-500">{title}</p>
          {isLoading ? (
            <Skeleton className="h-8 w-16 rounded-md" />
          ) : (
            <p className="text-2xl font-semibold">{value}</p>
          )}
          {description && <p className="text-xs text-default-400 mt-0.5">{description}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

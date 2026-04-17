import type { ReactNode } from 'react';

import {
  Chip,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContent,
  TableHeader,
  TableRow,
} from '@heroui/react';

import { CompatButton as Button } from '../../../core/components/heroui-compat';

interface PendingItem {
  id: string;
  title: string;
  subtitle?: string;
  status: string;
  date: string;
}

interface PendingQueueProps {
  readonly items: PendingItem[];
  readonly isLoading?: boolean;
  readonly total?: number;
  readonly emptyMessage?: string;
  readonly actions?: (item: PendingItem) => ReactNode;
  readonly onViewAll?: () => void;
  readonly title: string;
}

export type { PendingItem };

export function PendingQueue({
  items,
  isLoading,
  total,
  emptyMessage = 'No pending items',
  actions,
  onViewAll,
  title,
}: PendingQueueProps) {
  const displayItems = items.slice(0, 5);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner size="sm" />
        <span className="ml-2 text-sm text-default-500">Loading {title.toLowerCase()}...</span>
      </div>
    );
  }

  if (displayItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-default-400">
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div>
      <Table aria-label={title}>
        <TableContent>
          <TableHeader>
            <TableColumn>ITEM</TableColumn>
            <TableColumn>STATUS</TableColumn>
            <TableColumn>DATE</TableColumn>
            {actions ? <TableColumn>ACTIONS</TableColumn> : <TableColumn>_</TableColumn>}
          </TableHeader>
          <TableBody>
            {displayItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    {item.subtitle && <p className="text-xs text-default-400">{item.subtitle}</p>}
                  </div>
                </TableCell>
                <TableCell>
                  <Chip size="sm" variant="soft" color="warning">
                    {item.status}
                  </Chip>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-default-500">{item.date}</span>
                </TableCell>
                <TableCell>{actions ? actions(item) : null}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </TableContent>
      </Table>

      {onViewAll && items.length > 0 && (
        <div className="flex justify-end pt-3 border-t border-default-100">
          <Button size="sm" variant="ghost" onPress={onViewAll}>
            View All ({total ?? items.length})
          </Button>
        </div>
      )}
    </div>
  );
}

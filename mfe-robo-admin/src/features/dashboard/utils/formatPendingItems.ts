import type { PendingItem } from '../components/PendingQueue';

type ResponseData = { data?: Array<Record<string, unknown>> } | undefined;

export function formatPortfolioItems(data: unknown): PendingItem[] {
  const response = data as ResponseData;
  return (
    response?.data?.map((item) => ({
      id: String(item.id),
      title: `Portfolio ${item.requestType === 'ADMIN_INITIATED' ? 'Admin' : 'Client'} Request`,
      subtitle: [item.initiatorName, item.accountName].filter(Boolean).join(' - ') || undefined,
      status: (item.statusDisplayName as string) ?? String(item.status),
      date: String(item.createdAt).slice(0, 10),
    })) ?? []
  );
}

function formatFinancialItems(data: unknown, label: string): PendingItem[] {
  const response = data as ResponseData;
  return (
    response?.data?.map((item) => ({
      id: String(item.id),
      title: item.amount
        ? label + ' - ' + String(item.currency ?? '$') + String(item.amount)
        : label,
      subtitle: (item.requesterName as string) ?? undefined,
      status: (item.statusDisplayName as string) ?? String(item.status),
      date: String(item.requestDate ?? item.createdAt).slice(0, 10),
    })) ?? []
  );
}

export const formatWithdrawalItems = (data: unknown) => formatFinancialItems(data, 'Withdrawal');
export const formatFundingItems = (data: unknown) => formatFinancialItems(data, 'Funding');

export function getPendingTotal(data: unknown): number {
  return (data as { total?: number } | undefined)?.total ?? 0;
}

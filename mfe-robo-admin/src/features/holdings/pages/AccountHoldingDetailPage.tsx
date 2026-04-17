import { useState } from 'react';

import { Tab, TabList, TabPanel, Tabs } from '@heroui/react';
import { useParams, useSearchParams } from 'react-router';

import { LoadingState } from '../../../core/components/LoadingState';
import { PageHeader } from '../../../core/components/PageHeader';
import { BalanceSummaryCard } from '../components/BalanceSummaryCard';
import { HoldingBreakdownTable } from '../components/HoldingBreakdownTable';
import { MovementHistoryTable } from '../components/MovementHistoryTable';
import { useAccountBalance, useAccountHoldings, useAccountMovements } from '../hooks/useHoldings';

export default function AccountHoldingDetailPage() {
  const { accountId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('holdings');

  const { data: holdingsData, isLoading: isHoldingsLoading } = useAccountHoldings(accountId!);
  const { data: balance, isLoading: isBalanceLoading } = useAccountBalance(accountId!);
  const movementPage = Number(searchParams.get('movementPage') ?? '1');
  const movementLimit = 10;
  const { data: movementsData, isLoading: isMovementsLoading } = useAccountMovements(accountId!, {
    page: movementPage,
    limit: movementLimit,
  });

  const handleMovementPageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('movementPage', String(newPage));
    setSearchParams(params);
  };

  if (isHoldingsLoading && isBalanceLoading) {
    return (
      <div>
        <PageHeader
          title="Account Holdings"
          breadcrumbs={[{ label: 'Holdings', path: '/holdings' }, { label: 'Loading...' }]}
        />
        <LoadingState type="detail" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Account ${accountId}`}
        breadcrumbs={[{ label: 'Holdings', path: '/holdings' }, { label: `Account ${accountId}` }]}
      />

      <Tabs
        selectedKey={activeTab}
        onSelectionChange={(key) => setActiveTab(key as string)}
        className="mb-6"
      >
        <TabList>
          <Tab id="holdings">Holdings</Tab>
          <Tab id="balance">Balance</Tab>
          <Tab id="movements">Movements</Tab>
        </TabList>
        <TabPanel id="holdings">
          <div className="mt-4">
            <HoldingBreakdownTable
              holdings={holdingsData?.data ?? []}
              isLoading={isHoldingsLoading}
            />
          </div>
        </TabPanel>
        <TabPanel id="balance">
          <div className="mt-4">
            <BalanceSummaryCard balance={balance} isLoading={isBalanceLoading} />
          </div>
        </TabPanel>
        <TabPanel id="movements">
          <div className="mt-4">
            <MovementHistoryTable
              movements={movementsData?.data ?? []}
              isLoading={isMovementsLoading}
              pagination={{
                page: movementPage,
                pageSize: movementLimit,
                total: movementsData?.total ?? 0,
                onPageChange: handleMovementPageChange,
              }}
            />
          </div>
        </TabPanel>
      </Tabs>
    </div>
  );
}

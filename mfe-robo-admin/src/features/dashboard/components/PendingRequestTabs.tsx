import { Card, CardContent, CardHeader, Tab, TabList, TabPanel, Tabs } from '@heroui/react';
import { CreditCard, Eye, FileText, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router';

import { ROUTES } from '../../../constants/routes';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PendingQueue, type PendingItem } from './PendingQueue';

interface PendingRequestTabsProps {
  readonly title: string;
  readonly portfolioItems: PendingItem[];
  readonly withdrawalItems: PendingItem[];
  readonly fundingItems: PendingItem[];
  readonly portfolioTotal: number;
  readonly withdrawalTotal: number;
  readonly fundingTotal: number;
  readonly portfolioLoading: boolean;
  readonly withdrawalsLoading: boolean;
  readonly fundingLoading: boolean;
}

function ReviewButton({ route }: { readonly route: string }) {
  const navigate = useNavigate();
  return (
    <Button
      size="sm"
      variant="ghost"
      color="primary"
      startContent={<Eye size={14} />}
      onPress={() => navigate(route)}
    >
      Review
    </Button>
  );
}

function renderPortfolioActions(item: PendingItem) {
  return <ReviewButton route={ROUTES.PORTFOLIO_REQUEST_DETAIL(item.id)} />;
}

function renderWithdrawalActions(item: PendingItem) {
  return <ReviewButton route={ROUTES.WITHDRAWAL_REQUEST_DETAIL(item.id)} />;
}

function renderFundingActions(item: PendingItem) {
  return <ReviewButton route={ROUTES.FUNDING_REQUEST_DETAIL(item.id)} />;
}

export function PendingRequestTabs({
  title,
  portfolioItems,
  withdrawalItems,
  fundingItems,
  portfolioTotal,
  withdrawalTotal,
  fundingTotal,
  portfolioLoading,
  withdrawalsLoading,
  fundingLoading,
}: PendingRequestTabsProps) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between px-6 pt-5 pb-0">
        <h3 className="text-lg font-semibold">{title}</h3>
      </CardHeader>
      <CardContent className="px-6 pb-5">
        <Tabs aria-label="Pending request queues">
          <TabList>
            <Tab id="portfolio">
              <div className="flex items-center gap-2">
                <FileText size={16} />
                <span>Portfolio ({portfolioTotal})</span>
              </div>
            </Tab>
            <Tab id="withdrawal">
              <div className="flex items-center gap-2">
                <Wallet size={16} />
                <span>Withdrawal ({withdrawalTotal})</span>
              </div>
            </Tab>
            <Tab id="funding">
              <div className="flex items-center gap-2">
                <CreditCard size={16} />
                <span>Funding ({fundingTotal})</span>
              </div>
            </Tab>
          </TabList>
          <TabPanel id="portfolio">
            <PendingQueue
              title="Portfolio Requests"
              items={portfolioItems}
              total={portfolioTotal}
              isLoading={portfolioLoading}
              onViewAll={() => navigate(ROUTES.PORTFOLIO_REQUESTS)}
              actions={renderPortfolioActions}
            />
          </TabPanel>
          <TabPanel id="withdrawal">
            <PendingQueue
              title="Withdrawal Requests"
              items={withdrawalItems}
              total={withdrawalTotal}
              isLoading={withdrawalsLoading}
              onViewAll={() => navigate(ROUTES.WITHDRAWAL_REQUESTS)}
              actions={renderWithdrawalActions}
            />
          </TabPanel>
          <TabPanel id="funding">
            <PendingQueue
              title="Funding Requests"
              items={fundingItems}
              total={fundingTotal}
              isLoading={fundingLoading}
              onViewAll={() => navigate(ROUTES.FUNDING_REQUESTS)}
              actions={renderFundingActions}
            />
          </TabPanel>
        </Tabs>
      </CardContent>
    </Card>
  );
}

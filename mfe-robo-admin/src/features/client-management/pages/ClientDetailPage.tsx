import { Tab, TabList, TabPanel, Tabs } from '@heroui/react';
import { useParams } from 'react-router';

import { LoadingState } from '../../../core/components/LoadingState';
import { PageHeader } from '../../../core/components/PageHeader';
import { AccountsTab } from '../components/AccountsTab';
import { PortfolioTab } from '../components/PortfolioTab';
import { ProfileTab } from '../components/ProfileTab';
import { RequestHistoryTab } from '../components/RequestHistoryTab';
import { RiskProfileTab } from '../components/RiskProfileTab';
import { useClient } from '../hooks/useClients';

export default function ClientDetailPage() {
  const { clientId } = useParams();
  const { data: client, isLoading } = useClient(clientId!);

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Client Detail"
          breadcrumbs={[{ label: 'Clients', path: '/clients' }, { label: 'Loading...' }]}
        />
        <LoadingState type="detail" />
      </div>
    );
  }

  if (!client) {
    return (
      <div>
        <PageHeader
          title="Client Not Found"
          breadcrumbs={[{ label: 'Clients', path: '/clients' }, { label: 'Not Found' }]}
        />
        <p className="text-default-500">The client could not be found.</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={client.name ?? 'Unnamed Client'}
        breadcrumbs={[{ label: 'Clients', path: '/clients' }, { label: client.name ?? client.id }]}
      />

      <Tabs aria-label="Client details">
        <TabList>
          <Tab id="profile">Profile</Tab>
          <Tab id="accounts">Accounts</Tab>
          <Tab id="risk-profile">Risk Profile</Tab>
          <Tab id="portfolio">Portfolio</Tab>
          <Tab id="request-history">Request History</Tab>
        </TabList>
        <TabPanel id="profile" className="pt-4">
          <ProfileTab client={client} />
        </TabPanel>
        <TabPanel id="accounts" className="pt-4">
          <AccountsTab clientId={client.id} />
        </TabPanel>
        <TabPanel id="risk-profile" className="pt-4">
          <RiskProfileTab />
        </TabPanel>
        <TabPanel id="portfolio" className="pt-4">
          <PortfolioTab />
        </TabPanel>
        <TabPanel id="request-history" className="pt-4">
          <RequestHistoryTab />
        </TabPanel>
      </Tabs>
    </div>
  );
}

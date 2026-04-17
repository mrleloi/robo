import {
  Card,
  CardContent,
  CardHeader,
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
import { ClipboardList, Users } from 'lucide-react';

import type { Client } from '../../client-management/types/client.types';
import type { PortfolioRequest } from '../../portfolio-requests/types/portfolio-request.types';
import {
  useClientCount,
  useRecentClients,
  useRecentPortfolioRequests,
} from '../hooks/useDashboard';
import { StatCard } from './StatCard';

function RecentClientsContent({
  isLoading,
  clients,
}: {
  readonly isLoading: boolean;
  readonly clients: Client[];
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner size="sm" />
        <span className="ml-2 text-sm text-default-500">Loading clients...</span>
      </div>
    );
  }

  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-default-400">
        <p className="text-sm">No clients found</p>
      </div>
    );
  }

  return (
    <Table aria-label="Recent clients">
      <TableContent>
        <TableHeader>
          <TableColumn>CLIENT</TableColumn>
          <TableColumn>STATUS</TableColumn>
          <TableColumn>JOINED</TableColumn>
        </TableHeader>
        <TableBody>
          {clients.map((client) => (
            <TableRow key={client.id}>
              <TableCell>
                <span className="text-sm font-medium">
                  {client.name ?? client.shortName ?? '-'}
                </span>
              </TableCell>
              <TableCell>
                <Chip
                  size="sm"
                  variant="soft"
                  color={client.status === 'active' ? 'success' : 'default'}
                >
                  {client.status}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="text-sm text-default-500">{client.createdAt?.slice(0, 10)}</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </TableContent>
    </Table>
  );
}

function RecentRequestsContent({
  isLoading,
  requests,
}: {
  readonly isLoading: boolean;
  readonly requests: PortfolioRequest[];
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner size="sm" />
        <span className="ml-2 text-sm text-default-500">Loading requests...</span>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-default-400">
        <p className="text-sm">No recent requests</p>
      </div>
    );
  }

  return (
    <Table aria-label="Recent portfolio requests">
      <TableContent>
        <TableHeader>
          <TableColumn>TYPE</TableColumn>
          <TableColumn>STATUS</TableColumn>
          <TableColumn>DATE</TableColumn>
        </TableHeader>
        <TableBody>
          {requests.map((req) => (
            <TableRow key={req.id}>
              <TableCell>
                <span className="text-sm font-medium">{req.requestType}</span>
              </TableCell>
              <TableCell>
                <Chip size="sm" variant="soft" color="warning">
                  {req.statusDisplayName ?? req.status}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="text-sm text-default-500">{req.createdAt?.slice(0, 10)}</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </TableContent>
    </Table>
  );
}

export function TradingRepDashboard() {
  const { data: clientCount = 0, isLoading: clientsLoading } = useClientCount();
  const { data: recentClients = [], isLoading: clientsListLoading } = useRecentClients();
  const { data: recentRequests = [], isLoading: requestsLoading } = useRecentPortfolioRequests();

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          title="Total Clients"
          value={clientCount}
          icon={<Users size={20} />}
          color="primary"
          description="Registered clients"
          isLoading={clientsLoading}
        />
        <StatCard
          title="Recent Requests"
          value={recentRequests.length}
          icon={<ClipboardList size={20} />}
          color="warning"
          description="Latest portfolio requests"
          isLoading={requestsLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Clients */}
        <Card>
          <CardHeader className="px-6 pt-5 pb-0">
            <h3 className="text-lg font-semibold">Recent Clients</h3>
          </CardHeader>
          <CardContent className="px-6 pb-5">
            <RecentClientsContent isLoading={clientsListLoading} clients={recentClients} />
          </CardContent>
        </Card>

        {/* My Pending Requests */}
        <Card>
          <CardHeader className="px-6 pt-5 pb-0">
            <h3 className="text-lg font-semibold">Recent Portfolio Requests</h3>
          </CardHeader>
          <CardContent className="px-6 pb-5">
            <RecentRequestsContent isLoading={requestsLoading} requests={recentRequests} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

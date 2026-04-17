import { Landmark, Users } from 'lucide-react';

import { useClientCount, useHoldingsCount } from '../hooks/useDashboard';
import { StatCard } from './StatCard';

export function StaffDashboard() {
  const { data: clientCount = 0, isLoading: clientsLoading } = useClientCount();
  const { data: holdingsCount = 0, isLoading: holdingsLoading } = useHoldingsCount();

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          title="Total Clients"
          value={clientCount.toLocaleString()}
          icon={<Users size={20} />}
          color="primary"
          description="All registered clients"
          isLoading={clientsLoading}
        />
        <StatCard
          title="Total Holdings"
          value={holdingsCount.toLocaleString()}
          icon={<Landmark size={20} />}
          color="success"
          description="Investment holdings"
          isLoading={holdingsLoading}
        />
      </div>
    </div>
  );
}

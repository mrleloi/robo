import Header from '@/layouts/Header';
import Sidebar from '@/layouts/Sidebar';
import { useAuthStore } from '@/store/useAuthStore';
import { useClientStore } from '@/store/useClientStore';
import { Outlet } from 'react-router';

import ClientGate from '@/components/ClientGate';
import ProtectedRoute from '@/components/ProtectedRoute';

const TR_ROLE = 'trading-representative';

export default function AppLayout() {
  const { user } = useAuthStore();
  const { selectedClient } = useClientStore();
  const isTr = user?.role === TR_ROLE;
  const needsClientSelection = isTr && !selectedClient;

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden bg-surface-secondary p-2 md:p-3 gap-2 md:gap-3">
        <Sidebar />

        <div className="flex flex-1 flex-col min-w-0 gap-2 md:gap-3 overflow-hidden">
          <Header />
          {needsClientSelection ? (
            <main className="flex-1 rounded-2xl bg-surface p-4 md:p-8 overflow-auto scroll-area">
              <ClientGate />
            </main>
          ) : (
            <main className="flex-1 rounded-2xl bg-surface p-4 md:p-8 overflow-auto scroll-area">
              <Outlet />
            </main>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

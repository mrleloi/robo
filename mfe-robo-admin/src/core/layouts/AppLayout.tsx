import { Outlet } from 'react-router';

import Header from './Header';
import Sidebar from './Sidebar';

export default function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-secondary p-2 md:p-3 gap-2 md:gap-3">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0 gap-2 md:gap-3 overflow-hidden">
        <Header />
        <main className="flex-1 rounded-2xl bg-surface p-4 md:p-8 overflow-auto scroll-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
